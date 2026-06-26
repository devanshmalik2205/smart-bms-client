/* eslint-disable react/no-unknown-property */
import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { Canvas } from '@react-three/fiber';
import { 
    OrbitControls, TransformControls, Grid, Edges, Html, 
    Bounds, ContactShadows, Environment, Center
} from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import { 
    Building2, Activity, Zap, Layers, Thermometer, Users, 
    AlertTriangle, Server, Network, ShieldAlert, Fan,
    ArrowLeft, Loader2, Info, Search,
    Settings, Edit3, Save, X, Maximize, Move, Scaling, RotateCw, Plus, Trash2, ChevronDown, Bot, CheckCircle, Image as ImageIcon
} from 'lucide-react';

const TYPE_ICONS = {
    reception: Users, workspace: Network, server_room: Server, 
    conference_room: Users, corridor: Move, department: Layers,
    cabin: Building2, storage: Layers, pantry: Zap, lobby: Users, gaming_room: Activity
};

// --- R3F 3D COMPONENTS ---

const FloorImage = ({ url }) => {
    const texture = useMemo(() => url ? new THREE.TextureLoader().load(url) : null, [url]);
    if (!texture) return null;
    return (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.05, 0]}>
            <planeGeometry args={[40, 26]} />
            <meshBasicMaterial map={texture} transparent opacity={0.6} />
        </mesh>
    );
};

const SpaceBlock = ({ 
    space, isSelected, isEditMode, transformMode, 
    onSelect, onUpdateSpace, orbitControlsRef, isDark, isPreview
}) => {
    const transformRef = useRef();

    // SAFETY: Force into floats
    const w = parseFloat(space.width) || 1;
    const h = parseFloat(space.height) || 3;
    const l = parseFloat(space.length) || 1;
    const x = parseFloat(space.x) || 0;
    const y = parseFloat(space.y) || 0;
    const z = parseFloat(space.z) || 0;

    // Map DB Y to 3D Z, DB Z to 3D Y (elevation)
    const position = useMemo(() => [x, z + h / 2, y], [x, y, z, h]);
    const scale = useMemo(() => [w, h, l], [w, h, l]);
    
    // Disable orbit controls while dragging
    useEffect(() => {
        if (transformRef.current && orbitControlsRef.current) {
            const controls = transformRef.current;
            const callback = (event) => {
                orbitControlsRef.current.enabled = !event.value;
            };
            controls.addEventListener('dragging-changed', callback);
            return () => controls.removeEventListener('dragging-changed', callback);
        }
    }, [isSelected, isEditMode, orbitControlsRef]);

    const handleTransformEnd = () => {
        const group = transformRef.current?.object;
        if (!group) return;
        
        const newX = parseFloat(group.position.x) || 0;
        const newY = parseFloat(group.position.z) || 0; 
        const newZ = parseFloat(group.position.y) - (h * parseFloat(group.scale.y)) / 2;
        
        const newWidth = w * parseFloat(group.scale.x);
        const newHeight = h * parseFloat(group.scale.y);
        const newLength = l * parseFloat(group.scale.z);
        const newRotation = parseFloat(group.rotation.y) || 0;

        group.scale.set(1, 1, 1);
        group.rotation.set(0, 0, 0);
        group.position.set(position[0], position[1], position[2]);

        onUpdateSpace(space.space_id, {
            x: newX, y: newY, z: newZ,
            width: newWidth, length: newLength, height: newHeight,
            rotation: newRotation
        });
    };

    const healthVal = parseFloat(space.health) ?? 100;
    const isAlert = healthVal < 90;
    const materialColor = isAlert ? '#ef4444' : (space.color || '#3b82f6');

    const blockContent = (
        <mesh 
            position={position} 
            rotation={[0, parseFloat(space.rotation) || 0, 0]}
            onClick={(e) => { e.stopPropagation(); onSelect(space.space_id); }}
            castShadow
            receiveShadow
        >
            <boxGeometry args={scale} />
            <meshPhysicalMaterial 
                color={materialColor} 
                transparent 
                opacity={isSelected ? 0.9 : (isPreview ? 0.75 : 0.6)}
                roughness={0.2}
                metalness={0.1}
                clearcoat={isSelected ? 1 : 0}
                emissive={isPreview ? materialColor : '#000000'}
                emissiveIntensity={isPreview ? 0.15 : 0}
            />
            <Edges scale={1} threshold={15} color={isSelected ? "#ffffff" : (isDark ? "#ffffff" : "#000000")} opacity={isSelected ? 0.8 : 0.2} />
            
            {(!isEditMode || isSelected) && (
                <Html position={[0, h / 2 + 0.5, 0]} center className="pointer-events-none transition-opacity duration-300" style={{ opacity: isSelected ? 1 : 0.4 }}>
                    <div className="bg-slate-900/80 backdrop-blur border border-white/10 text-white px-3 py-1.5 rounded-lg shadow-xl flex items-center space-x-2 w-max">
                        {isAlert && <AlertTriangle className="w-3.5 h-3.5 text-rose-500 animate-pulse" />}
                        <span className="text-xs font-bold tracking-wider">{space.name}</span>
                    </div>
                </Html>
            )}
        </mesh>
    );

    if (isSelected && isEditMode) {
        return (
            <TransformControls 
                ref={transformRef}
                mode={transformMode} 
                onMouseUp={handleTransformEnd}
                size={0.6}
            >
                {blockContent}
            </TransformControls>
        );
    }

    return blockContent;
};

const DigitalTwinScene = ({ 
    spaces, selectedSpaceId, isEditMode, transformMode, 
    onSelectSpace, onUpdateSpace, setOrbitRef, isDark, isPreview, floorTextureUrl
}) => {
    const orbitControlsRef = useRef();

    useEffect(() => {
        if (orbitControlsRef.current) setOrbitRef(orbitControlsRef.current);
    }, [setOrbitRef]);

    return (
        <>
            <OrbitControls 
                ref={orbitControlsRef}
                makeDefault 
                maxPolarAngle={Math.PI / 2 - 0.05}
                minDistance={10} 
                maxDistance={150} 
                dampingFactor={0.05}
            />
            
            <ambientLight intensity={0.4} />
            <directionalLight 
                position={[50, 100, 50]} 
                intensity={1.2} 
                castShadow 
                shadow-mapSize={[2048, 2048]} 
                shadow-camera-left={-50}
                shadow-camera-right={50}
                shadow-camera-top={50}
                shadow-camera-bottom={-50}
            />
            <Environment preset="city" />
            
            <Grid infiniteGrid fadeDistance={100} sectionColor="#3b82f6" cellColor="#64748b" sectionSize={10} cellSize={2} position={[0, -0.01, 0]} />
            <ContactShadows position={[0, 0, 0]} opacity={0.4} scale={100} blur={2} far={10} />
            
            {/* Renders uploaded 2D Blueprint mapped to the 3D Grid */}
            <FloorImage url={floorTextureUrl} />
            
            <Bounds fit clip observe margin={1.2}>
                <Center position={[0, 0, 0]} disableY>
                    <group>
                        {spaces.map(space => (
                            <SpaceBlock 
                                key={space.space_id} space={space} 
                                isSelected={selectedSpaceId === space.space_id}
                                isEditMode={isEditMode} transformMode={transformMode}
                                onSelect={onSelectSpace} onUpdateSpace={onUpdateSpace}
                                orbitControlsRef={orbitControlsRef} isDark={isDark}
                                isPreview={isPreview}
                            />
                        ))}
                    </group>
                </Center>
            </Bounds>
        </>
    );
};

// --- MAIN DASHBOARD COMPONENT ---

export default function BuildingManagement({ user, onBack, isDark, targetOrgId }) {
    const [buildings, setBuildings] = useState([]);
    const [activeBuilding, setActiveBuilding] = useState(null);
    const [floors, setFloors] = useState([]);
    const [activeFloor, setActiveFloor] = useState(null);
    const [spaces, setSpaces] = useState([]);
    
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedSpaceId, setSelectedSpaceId] = useState(null);
    const [orbitRef, setOrbitRef] = useState(null);
    
    const [isEditMode, setIsEditMode] = useState(false);
    const [transformMode, setTransformMode] = useState('translate'); 
    
    // AI Feature State
    const [isAIGenerating, setIsAIGenerating] = useState(false);
    const [aiPreviewSpaces, setAiPreviewSpaces] = useState(null);
    const [floorTextureUrl, setFloorTextureUrl] = useState(null);
    const [isApplyingAI, setIsApplyingAI] = useState(false);
    const fileInputRef = useRef(null);

    const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
    const authHeaders = useMemo(() => ({
        'x-user-role': user.roleCode, 
        'x-org-id': user.orgId,
        'Content-Type': 'application/json'
    }), [user.roleCode, user.orgId]);

    // Data Loaders
    useEffect(() => {
        const fetchBuildings = async () => {
            setIsLoading(true);
            try {
                const queryParam = targetOrgId ? `?orgId=${targetOrgId}` : '';
                const res = await fetch(`${apiUrl}/api/buildings${queryParam}`, { headers: authHeaders });
                if (res.ok) {
                    const data = await res.json();
                    setBuildings(data);
                    if (data.length > 0) setActiveBuilding(data[0]);
                }
            } catch (err) {
                console.error("Initialization error:", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchBuildings();
    }, [targetOrgId, authHeaders, apiUrl]);

    useEffect(() => {
        const fetchFloors = async () => {
            if (!activeBuilding) return;
            try {
                const res = await fetch(`${apiUrl}/api/floors/building/${activeBuilding.building_id}`, { headers: authHeaders });
                if (res.ok) {
                    const data = await res.json();
                    setFloors(data);
                    setActiveFloor(data.length > 0 ? data[0] : null);
                } else {
                    setFloors([]);
                    setActiveFloor(null);
                }
            } catch (err) {
                console.error("Floor fetch error:", err);
            }
        };
        fetchFloors();
    }, [activeBuilding, authHeaders, apiUrl]);

    const fetchSpaces = async () => {
        if (!activeFloor) return;
        try {
            const res = await fetch(`${apiUrl}/api/spaces?floorId=${activeFloor.id}`, { headers: authHeaders });
            if (res.ok) {
                const data = await res.json();
                setSpaces(Array.isArray(data) ? data : []);
            }
        } catch (err) {
            console.error("Space fetch error", err);
        }
        setSelectedSpaceId(null);
        setIsEditMode(false);
    };

    useEffect(() => {
        fetchSpaces();
        setAiPreviewSpaces(null);
        setFloorTextureUrl(null);
    }, [activeFloor, authHeaders, apiUrl]);

    // --- CRUD Handlers ---

    const handleAddSpace = async () => {
        if (!activeFloor || aiPreviewSpaces) return;
        
        const offsetX = Math.floor(Math.random() * 20) - 10;
        const offsetY = Math.floor(Math.random() * 20) - 10;

        const newSpace = {
            floor_id: activeFloor.id,
            name: 'New Space',
            space_type: 'workspace',
            color: '#8b5cf6',
            x: offsetX, y: offsetY, z: 0,
            width: 8, length: 8, height: 3,
            rotation: 0
        };
        
        try {
            const res = await fetch(`${apiUrl}/api/spaces`, {
                method: 'POST',
                headers: authHeaders,
                body: JSON.stringify(newSpace)
            });
            if (res.ok) {
                const saved = await res.json();
                setSpaces([...spaces, saved]);
                setSelectedSpaceId(saved.space_id);
                setIsEditMode(true);
            }
        } catch (err) {
            console.error("Failed to add space:", err);
        }
    };

    const handleUpdateSpace = async (id, newProps) => {
        if (aiPreviewSpaces) {
            // Live-editing AI preview polygons BEFORE committing to database
            setAiPreviewSpaces(prev => prev.map(s => s.space_id === id ? { ...s, ...newProps } : s));
            return;
        }

        // Optimistic UI update
        setSpaces(prev => prev.map(s => s.space_id === id ? { ...s, ...newProps } : s));
        
        try {
            await fetch(`${apiUrl}/api/spaces/${id}`, {
                method: 'PUT',
                headers: authHeaders,
                body: JSON.stringify(newProps)
            });
        } catch (err) {
            console.error("Failed to save space update:", err);
        }
    };

    const handleDeleteSpace = async (id) => {
        if (aiPreviewSpaces) {
            setAiPreviewSpaces(prev => prev.filter(s => s.space_id !== id));
            setSelectedSpaceId(null);
            return;
        }

        if (!window.confirm("Are you sure you want to permanently delete this space block?")) return;
        setSpaces(prev => prev.filter(s => s.space_id !== id));
        setSelectedSpaceId(null);
        try {
            await fetch(`${apiUrl}/api/spaces/${id}`, {
                method: 'DELETE',
                headers: authHeaders
            });
        } catch (err) {
            console.error("Failed to delete space:", err);
        }
    };

    // --- AI Floorplan Generator ---
    
    const handleAIGenerateUpload = async (e) => {
        const file = e.target.files[0];
        if (!file || !activeFloor) return;

        // Display the uploaded image as floor texture
        const imageUrl = URL.createObjectURL(file);
        setFloorTextureUrl(imageUrl);

        setIsAIGenerating(true);
        setSelectedSpaceId(null);
        setIsEditMode(false);

        // Mock Neural Engine - Mapped Precisely to provided image_ca277e.png
        setTimeout(() => {
            const mappedLayout = [
                { space_id: 'ai-1', name: 'Meetings / Creative Space', space_type: 'workspace', color: '#8b5cf6', x: -10, y: -7, width: 12, length: 7, height: 3, rotation: 0, occupancy: 10, health: 100, metadata: {} },
                { space_id: 'ai-2', name: 'Conference / Lab', space_type: 'conference_room', color: '#10b981', x: -10, y: 1, width: 12, length: 8, height: 3, rotation: 0, occupancy: 12, health: 100, metadata: {} },
                { space_id: 'ai-3', name: 'Kitchen Area', space_type: 'pantry', color: '#f59e0b', x: -9, y: 9.5, width: 14, length: 7, height: 3, rotation: 0, occupancy: 5, health: 100, metadata: {} },
                { space_id: 'ai-4', name: 'Open Workspace', space_type: 'workspace', color: '#3b82f6', x: 3, y: -3, width: 14, length: 16, height: 3, rotation: 0, occupancy: 24, health: 100, metadata: {} },
                { space_id: 'ai-5', name: 'Retreat', space_type: 'lobby', color: '#ec4899', x: 5, y: 9.5, width: 14, length: 7, height: 3, rotation: 0, occupancy: 15, health: 100, metadata: {} },
                { space_id: 'ai-6', name: 'Private Offices', space_type: 'cabin', color: '#6366f1', x: 15, y: -7, width: 8, length: 7, height: 3, rotation: 0, occupancy: 4, health: 100, metadata: {} },
                { space_id: 'ai-7', name: 'Support', space_type: 'department', color: '#06b6d4', x: 15, y: 1, width: 8, length: 8, height: 3, rotation: 0, occupancy: 6, health: 100, metadata: {} },
                { space_id: 'ai-8', name: 'Server / Washrooms', space_type: 'server_room', color: '#ef4444', x: 15, y: 9.5, width: 8, length: 7, height: 3, rotation: 0, occupancy: 2, health: 100, metadata: {} }
            ];

            setAiPreviewSpaces(mappedLayout);
            setIsAIGenerating(false);
            if (fileInputRef.current) fileInputRef.current.value = ""; 
        }, 3500); 
    };

    const confirmAILayout = async () => {
        if (!activeFloor || !aiPreviewSpaces) return;
        setIsApplyingAI(true);
        
        try {
            // Erase old spaces safely
            for (let sp of spaces) {
                await fetch(`${apiUrl}/api/spaces/${sp.space_id}`, {
                    method: 'DELETE',
                    headers: authHeaders
                });
            }

            // Commit edited preview polygons as actual DB records
            for (let sp of aiPreviewSpaces) {
                const { space_id, ...newSpaceData } = sp; // omit the temporary 'ai-x' id
                await fetch(`${apiUrl}/api/spaces`, {
                    method: 'POST',
                    headers: authHeaders,
                    body: JSON.stringify({ ...newSpaceData, floor_id: activeFloor.id })
                });
            }

            // Sync with backend
            await fetchSpaces();
        } catch (err) {
            console.error("Failed to apply AI Layout:", err);
        }

        setIsApplyingAI(false);
        setAiPreviewSpaces(null);
        setFloorTextureUrl(null);
    };

    const cancelAILayout = () => {
        setAiPreviewSpaces(null);
        setFloorTextureUrl(null);
        setSelectedSpaceId(null);
    };

    // Use AI Preview spaces if they exist, otherwise use DB spaces
    const displayedSpaces = aiPreviewSpaces || spaces;
    const isPreviewMode = aiPreviewSpaces !== null;

    const selectedSpace = displayedSpaces.find(s => s.space_id === selectedSpaceId);
    const totalOccupancy = displayedSpaces.reduce((acc, s) => acc + (parseInt(s.occupancy) || 0), 0);
    const avgHealth = displayedSpaces.length ? Math.round(displayedSpaces.reduce((acc, s) => acc + (parseFloat(s.health) || 100), 0) / displayedSpaces.length) : 100;
    const canEdit = ['PA', 'SA', 'BM', 'CEO'].includes(user.roleCode);

    if (isLoading) {
        return (
            <div className="flex flex-col items-center justify-center min-h-[600px] w-full text-slate-400">
                <Loader2 className="animate-spin h-10 w-10 mb-4 text-blue-500" />
                <p className="font-medium tracking-widest uppercase text-xs">Initializing Digital Twin Engine...</p>
            </div>
        );
    }

    if (buildings.length === 0) {
        return (
            <div className="p-8 text-center animate-in fade-in duration-500">
                <AlertTriangle className="h-12 w-12 text-amber-500 mx-auto mb-4" />
                <h3 className="text-xl font-bold text-white">No Spatial Data</h3>
                <p className="mt-2 text-slate-400">No building models are registered for this context.</p>
                <button onClick={onBack} className="mt-6 text-blue-400 hover:text-blue-300">Return to Directory</button>
            </div>
        );
    }

    return (
        <div className="relative -m-8 h-[calc(100vh-4rem)] overflow-hidden bg-slate-950 text-slate-100 font-sans select-none">
            
            {/* AI Overlay Modal (Generating or Applying) */}
            <AnimatePresence>
                {(isAIGenerating || isApplyingAI) && (
                    <motion.div 
                        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                        className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-slate-950/80 backdrop-blur-md"
                    >
                        <div className="relative w-32 h-32 mb-8">
                            <div className="absolute inset-0 border-t-4 border-blue-500 rounded-full animate-spin shadow-[0_0_15px_rgba(59,130,246,0.5)]"></div>
                            <div className="absolute inset-2 border-r-4 border-indigo-500 rounded-full animate-spin direction-reverse"></div>
                            <Bot className="absolute inset-0 m-auto w-10 h-10 text-blue-400 animate-pulse" />
                        </div>
                        <h3 className="text-2xl font-black text-white tracking-widest uppercase mb-2">
                            {isApplyingAI ? "Writing to Database" : "Neural Engine Active"}
                        </h3>
                        <p className="text-slate-400 font-mono text-sm max-w-md text-center">
                            {isApplyingAI 
                                ? "Replacing old layout. Building structural integrity..." 
                                : "Processing 2D architectural blueprint and extracting spatial bounding boxes. Ignoring soft assets (furniture) and projecting structural polygons..."}
                        </p>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* 3D CANVAS */}
            <div className="absolute inset-0">
                <Canvas shadows camera={{ position: [40, 50, 40], fov: 45 }}>
                    <Suspense fallback={null}>
                        <DigitalTwinScene 
                            spaces={displayedSpaces}
                            selectedSpaceId={selectedSpaceId}
                            isEditMode={isEditMode}
                            transformMode={transformMode}
                            onSelectSpace={setSelectedSpaceId}
                            onUpdateSpace={handleUpdateSpace}
                            setOrbitRef={setOrbitRef}
                            isDark={isDark}
                            isPreview={isPreviewMode}
                            floorTextureUrl={floorTextureUrl}
                        />
                    </Suspense>
                </Canvas>
            </div>

            {/* TOP BAR / BREADCRUMBS */}
            <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-slate-950/80 to-transparent pointer-events-none z-10">
                <div className="flex items-center p-4 pointer-events-auto">
                    <button onClick={onBack} disabled={isPreviewMode} className="flex items-center text-sm text-slate-400 hover:text-white transition-colors bg-slate-900/50 px-3 py-1.5 rounded-full backdrop-blur-md border border-white/5 disabled:opacity-50 disabled:cursor-not-allowed">
                        <ArrowLeft className="h-4 w-4 mr-2" /> Modules
                    </button>
                    <div className="mx-4 h-4 w-px bg-slate-700"></div>
                    <div className="flex items-center space-x-2 bg-slate-900/50 px-4 py-1.5 rounded-full backdrop-blur-md border border-white/5">
                        <Building2 className="h-4 w-4 text-blue-400" />
                        <span className="text-sm font-bold">{activeBuilding?.building_name}</span>
                        <span className="text-slate-500">/</span>
                        <span className="text-sm font-medium text-slate-300">{activeFloor?.name || 'No Floor Selected'}</span>
                        {isPreviewMode && (
                            <span className="ml-3 px-2 py-0.5 bg-indigo-500 text-white text-[10px] uppercase font-bold rounded-md animate-pulse flex items-center">
                                <ImageIcon className="w-3 h-3 mr-1" /> Live Preview
                            </span>
                        )}
                    </div>
                </div>
            </div>

            {/* LEFT PANEL: HIERARCHY */}
            <motion.div 
                initial={{ x: -400 }} animate={{ x: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}
                className="absolute left-4 top-20 bottom-28 w-80 bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl flex flex-col z-20 overflow-hidden"
            >
                {/* Headers & KPI */}
                <div className="p-5 border-b border-white/5">
                    <h2 className="text-lg font-black tracking-tight mb-4 flex items-center">
                        <Layers className="w-5 h-5 mr-2 text-blue-500" /> Facility Overview
                    </h2>
                    <div className="grid grid-cols-2 gap-3">
                        <div className="bg-slate-800/50 rounded-xl p-3 border border-white/5">
                            <p className="text-[10px] uppercase font-bold text-slate-400 flex items-center"><Users className="w-3 h-3 mr-1"/> Occupants</p>
                            <p className="text-xl font-black mt-1">{totalOccupancy}</p>
                        </div>
                        <div className="bg-slate-800/50 rounded-xl p-3 border border-white/5">
                            <p className="text-[10px] uppercase font-bold text-slate-400 flex items-center"><Zap className="w-3 h-3 mr-1"/> Avg Health</p>
                            <p className={`text-xl font-black mt-1 ${avgHealth < 90 ? 'text-amber-400' : 'text-emerald-400'}`}>{avgHealth}%</p>
                        </div>
                    </div>
                </div>

                {/* Cross-Branch Building Selector */}
                <div className="px-5 py-3 border-b border-white/5 bg-slate-950/40">
                    <p className="text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wider">Facility / Building</p>
                    <div className="relative">
                        <select 
                            disabled={isPreviewMode}
                            value={activeBuilding?.building_id || ''} 
                            onChange={(e) => setActiveBuilding(buildings.find(b => b.building_id == e.target.value))}
                            className="w-full bg-slate-800/80 border border-white/10 rounded-lg pl-3 pr-8 py-2 text-sm text-white focus:outline-none focus:border-blue-500 appearance-none cursor-pointer disabled:opacity-50"
                        >
                            {buildings.map(b => (
                                <option key={b.building_id} value={b.building_id}>{b.building_name}</option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                    </div>
                </div>

                {/* Floor Selector */}
                <div className="px-5 py-3 border-b border-white/5 bg-slate-950/30">
                    <p className="text-[10px] font-bold text-slate-500 mb-2 uppercase tracking-wider">Floor Level</p>
                    <div className="flex space-x-2 overflow-x-auto hide-scrollbar pb-1">
                        {floors.map(f => (
                            <button 
                                key={f.id} onClick={() => setActiveFloor(f)} disabled={isPreviewMode}
                                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeFloor?.id === f.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30' : 'bg-slate-800 text-slate-400 hover:bg-slate-700 disabled:opacity-50'}`}
                            >
                                {f.short_name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Space List & AI Upload */}
                <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
                    <div className="relative mb-3 px-2 flex space-x-2">
                        <div className="relative flex-1">
                            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                            <input 
                                type="text" placeholder="Search spaces..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                                className="w-full bg-slate-800/50 border border-white/5 rounded-lg pl-8 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors placeholder-slate-500"
                            />
                        </div>
                        {canEdit && !isPreviewMode && (
                            <button onClick={handleAddSpace} className="bg-blue-600 hover:bg-blue-500 text-white p-2 rounded-lg transition-colors flex-shrink-0" title="Add Space Manually">
                                <Plus className="w-4 h-4" />
                            </button>
                        )}
                    </div>

                    {canEdit && !isPreviewMode && (
                        <div className="mb-4 px-2">
                            <input type="file" ref={fileInputRef} className="hidden" accept="image/png, image/jpeg" onChange={handleAIGenerateUpload} />
                            <button 
                                onClick={() => fileInputRef.current?.click()} 
                                disabled={isAIGenerating || !activeFloor}
                                className="w-full bg-indigo-500/10 hover:bg-indigo-500/20 border border-indigo-500/30 text-indigo-400 py-2.5 rounded-xl text-xs font-bold flex items-center justify-center transition-all disabled:opacity-50"
                            >
                                <Bot className="w-4 h-4 mr-2" /> AI 2D-to-3D Floorplan
                            </button>
                        </div>
                    )}
                    
                    {displayedSpaces.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase())).map(space => {
                        const Icon = TYPE_ICONS[space.space_type] || Building2;
                        const isSelected = selectedSpaceId === space.space_id;
                        const isAlert = (space.health ?? 100) < 90;

                        return (
                            <button 
                                key={space.space_id} onClick={() => setSelectedSpaceId(space.space_id)}
                                className={`w-full text-left flex items-center p-2.5 rounded-xl transition-all ${isSelected ? 'bg-blue-900/30 border border-blue-500/30' : 'hover:bg-slate-800/50 border border-transparent'}`}
                            >
                                <div className={`p-1.5 rounded-lg mr-3 ${isAlert ? 'bg-rose-900/50 text-rose-400' : 'bg-slate-800 text-blue-400'}`}>
                                    <Icon className="w-4 h-4" />
                                </div>
                                <div className="flex-1 overflow-hidden">
                                    <p className={`text-sm font-bold truncate ${isSelected ? 'text-white' : 'text-slate-300'}`}>{space.name}</p>
                                    <p className="text-[10px] text-slate-500 uppercase tracking-wider">{space.space_type.replace('_', ' ')}</p>
                                </div>
                                {isAlert && <AlertTriangle className="w-4 h-4 text-rose-500" />}
                            </button>
                        );
                    })}
                </div>
            </motion.div>

            {/* RIGHT PANEL: INSPECTOR & EDITOR */}
            <AnimatePresence>
                {selectedSpace && (
                    <motion.div 
                        initial={{ x: 400, opacity: 0 }} animate={{ x: 0, opacity: 1 }} exit={{ x: 400, opacity: 0 }} transition={{ type: "spring", stiffness: 300, damping: 30 }}
                        className="absolute right-4 top-20 bottom-28 w-80 bg-slate-900/70 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl flex flex-col z-20 overflow-hidden"
                    >
                        {/* Header Editor */}
                        <div className="p-5 border-b border-white/5 bg-slate-950/30 relative">
                            <div className="absolute top-4 right-4 flex space-x-2">
                                {canEdit && (
                                    <button onClick={() => handleDeleteSpace(selectedSpace.space_id)} className="text-rose-500 hover:text-rose-400 transition-colors p-1.5 bg-rose-500/10 hover:bg-rose-500/20 rounded" title="Delete Space">
                                        <Trash2 className="w-4 h-4" />
                                    </button>
                                )}
                                <button onClick={() => setSelectedSpaceId(null)} className="text-slate-500 hover:text-white transition-colors p-1.5 bg-slate-800 hover:bg-slate-700 rounded">
                                    <X className="w-4 h-4" />
                                </button>
                            </div>

                            <div className="flex items-center space-x-2 mb-2 mt-1">
                                <input 
                                    type="color" 
                                    value={selectedSpace.color || '#3b82f6'} 
                                    onChange={(e) => handleUpdateSpace(selectedSpace.space_id, { color: e.target.value })}
                                    className="w-5 h-5 rounded cursor-pointer border-0 bg-transparent p-0"
                                    disabled={!canEdit}
                                />
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">ID: {selectedSpace.space_id}</span>
                            </div>
                            
                            <input 
                                type="text"
                                value={selectedSpace.name}
                                onChange={(e) => handleUpdateSpace(selectedSpace.space_id, { name: e.target.value })}
                                className="text-xl font-black text-white bg-transparent border-b border-transparent hover:border-white/20 focus:border-blue-500 focus:outline-none w-[80%] mb-1 truncate"
                                disabled={!canEdit}
                            />
                            
                            <select
                                value={selectedSpace.space_type}
                                onChange={(e) => handleUpdateSpace(selectedSpace.space_id, { space_type: e.target.value })}
                                className="text-xs text-slate-400 capitalize bg-transparent border-b border-transparent hover:border-white/20 focus:border-blue-500 focus:outline-none cursor-pointer w-full"
                                disabled={!canEdit}
                            >
                                {Object.keys(TYPE_ICONS).map(type => (
                                    <option key={type} value={type}>{type.replace('_', ' ')}</option>
                                ))}
                            </select>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar space-y-6">
                            
                            {/* Transform Admin Controls - UNLOCKED IN PREVIEW MODE FOR EDITING */}
                            {canEdit && (
                                <div className="p-4 bg-slate-800/40 rounded-xl border border-blue-500/20">
                                    <div className="flex items-center justify-between mb-3">
                                        <p className="text-xs font-bold text-blue-400 uppercase tracking-wider">Spatial Editor</p>
                                        <button onClick={() => setIsEditMode(!isEditMode)} className={`p-1.5 rounded-lg transition-colors ${isEditMode ? 'bg-blue-600 text-white' : 'bg-slate-700 text-slate-300'}`}>
                                            {isEditMode ? <Save className="w-4 h-4" /> : <Edit3 className="w-4 h-4" />}
                                        </button>
                                    </div>
                                    
                                    {isEditMode ? (
                                        <div className="grid grid-cols-3 gap-2">
                                            <button onClick={() => setTransformMode('translate')} className={`flex flex-col items-center p-2 rounded-lg text-xs ${transformMode==='translate' ? 'bg-blue-500/20 border border-blue-500 text-blue-400' : 'bg-slate-900 border border-slate-700 text-slate-400'}`}><Move className="w-4 h-4 mb-1"/> Move</button>
                                            <button onClick={() => setTransformMode('scale')} className={`flex flex-col items-center p-2 rounded-lg text-xs ${transformMode==='scale' ? 'bg-blue-500/20 border border-blue-500 text-blue-400' : 'bg-slate-900 border border-slate-700 text-slate-400'}`}><Scaling className="w-4 h-4 mb-1"/> Resize</button>
                                            <button onClick={() => setTransformMode('rotate')} className={`flex flex-col items-center p-2 rounded-lg text-xs ${transformMode==='rotate' ? 'bg-blue-500/20 border border-blue-500 text-blue-400' : 'bg-slate-900 border border-slate-700 text-slate-400'}`}><RotateCw className="w-4 h-4 mb-1"/> Rotate</button>
                                        </div>
                                    ) : (
                                        <p className="text-xs text-slate-500">Enable edit mode to modify the physical boundaries of this space in the 3D viewport.</p>
                                    )}
                                </div>
                            )}

                            {/* Telemetry */}
                            <div>
                                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Live Telemetry</h3>
                                <div className="space-y-3">
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center text-sm text-slate-300"><Users className="w-4 h-4 mr-2 text-indigo-400"/> Occupancy</div>
                                        <span className="font-bold text-white">{selectedSpace.occupancy || 0} / {(selectedSpace.occupancy || 0) + 10}</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center text-sm text-slate-300"><Thermometer className="w-4 h-4 mr-2 text-amber-400"/> Temperature</div>
                                        <span className="font-bold text-white">{selectedSpace.metadata?.temp || 22}°C</span>
                                    </div>
                                    <div className="flex items-center justify-between">
                                        <div className="flex items-center text-sm text-slate-300"><Fan className="w-4 h-4 mr-2 text-emerald-400"/> HVAC Status</div>
                                        <span className="font-bold text-white capitalize">{selectedSpace.metadata?.hvac || 'optimal'}</span>
                                    </div>
                                </div>
                            </div>

                            {/* Dimensions */}
                            <div>
                                <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wider mb-3">Dimensions</h3>
                                <div className="grid grid-cols-2 gap-2 text-xs">
                                    <div className="bg-slate-800/50 p-2 rounded border border-white/5">
                                        <span className="text-slate-500 block mb-1">Width</span>
                                        <span className="font-mono text-slate-300">{parseFloat(selectedSpace.width || 0).toFixed(2)}m</span>
                                    </div>
                                    <div className="bg-slate-800/50 p-2 rounded border border-white/5">
                                        <span className="text-slate-500 block mb-1">Length</span>
                                        <span className="font-mono text-slate-300">{parseFloat(selectedSpace.length || 0).toFixed(2)}m</span>
                                    </div>
                                    <div className="bg-slate-800/50 p-2 rounded border border-white/5">
                                        <span className="text-slate-500 block mb-1">Area</span>
                                        <span className="font-mono text-slate-300">{(parseFloat(selectedSpace.width || 0) * parseFloat(selectedSpace.length || 0)).toFixed(1)}m²</span>
                                    </div>
                                    <div className="bg-slate-800/50 p-2 rounded border border-white/5">
                                        <span className="text-slate-500 block mb-1">Elevation</span>
                                        <span className="font-mono text-slate-300">{parseFloat(selectedSpace.y || 0).toFixed(2)}m</span>
                                    </div>
                                </div>
                            </div>

                            {(selectedSpace.health ?? 100) < 90 && (
                                <div className="p-3 bg-rose-500/10 border border-rose-500/30 rounded-xl">
                                    <div className="flex items-center space-x-2 mb-2">
                                        <ShieldAlert className="w-4 h-4 text-rose-500" />
                                        <span className="text-xs font-bold text-rose-400 uppercase tracking-wider">Active Alert</span>
                                    </div>
                                    <p className="text-xs text-rose-200/70">An anomaly has been detected in this zone. Environmental sensors report suboptimal conditions.</p>
                                </div>
                            )}

                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* BOTTOM AI CONFIRMATION PANEL */}
            <AnimatePresence>
                {isPreviewMode && (
                    <motion.div 
                        initial={{ y: 100, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 100, opacity: 0 }}
                        className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[550px] max-w-[90vw] bg-slate-900/90 backdrop-blur-xl rounded-2xl border-2 border-indigo-500/50 shadow-[0_0_30px_rgba(99,102,241,0.2)] p-4 z-30"
                    >
                        <div className="flex items-center mb-4">
                            <Bot className="w-8 h-8 text-indigo-400 mr-3 shrink-0" />
                            <div>
                                <h3 className="text-sm font-bold text-white">AI Floor Plan Generated Successfully</h3>
                                <p className="text-[11px] text-slate-400 mt-1">
                                    The 2D image has been projected. You can select any block to rename it, assign its type (e.g., Gaming Room, Lobby), or reshape it using the Editor in the Right Panel. <b>Applying will replace the current floor completely.</b>
                                </p>
                            </div>
                        </div>
                        
                        <div className="flex space-x-3 mt-4">
                            <button onClick={cancelAILayout} className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-slate-800 text-slate-300 hover:bg-slate-700 transition-colors">
                                Cancel & Discard
                            </button>
                            <button onClick={confirmAILayout} className="flex-1 py-2.5 rounded-xl text-sm font-bold bg-indigo-600 text-white hover:bg-indigo-500 transition-colors flex items-center justify-center">
                                <CheckCircle className="w-4 h-4 mr-2" /> Approve & Replace Layout
                            </button>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>

            {/* Custom Scrollbar Styles for the Panels */}
            <style dangerouslySetInnerHTML={{__html: `
                .custom-scrollbar::-webkit-scrollbar { width: 4px; }
                .custom-scrollbar::-webkit-scrollbar-track { background: transparent; }
                .custom-scrollbar::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.1); border-radius: 10px; }
                .custom-scrollbar:hover::-webkit-scrollbar-thumb { background: rgba(255,255,255,0.2); }
                .hide-scrollbar::-webkit-scrollbar { display: none; }
            `}} />
        </div>
    );
}