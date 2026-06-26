/* eslint-disable react/no-unknown-property */
import React, { useState, useEffect, useRef, useMemo, Suspense } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { 
    OrbitControls, TransformControls, Grid, Edges, Html, 
    Bounds, useBounds, ContactShadows, Environment, Center
} from '@react-three/drei';
import { motion, AnimatePresence } from 'framer-motion';
import * as THREE from 'three';
import { 
    Building2, Activity, Zap, Layers, Thermometer, Users, 
    AlertTriangle, Server, Network, ShieldAlert, Cpu, Fan,
    ArrowLeft, Loader2, Info, Search, Play, Pause, FastForward,
    Settings, Edit3, Save, X, Maximize, Move, Scaling, RotateCw, Plus
} from 'lucide-react';

// --- FALLBACK MOCK DATA ---
const MOCK_SPACES = [
    { space_id: 1, name: 'Main Lobby', space_type: 'reception', color: '#3b82f6', x: 0, y: -10, z: 0, width: 25, length: 15, height: 4, rotation: 0, occupancy: 24, health: 98, metadata: { temp: 22, hvac: 'optimal' } },
    { space_id: 2, name: 'Engineering Pod A', space_type: 'workspace', color: '#8b5cf6', x: -18, y: 10, z: 0, width: 20, length: 25, height: 3, rotation: 0, occupancy: 42, health: 100, metadata: { temp: 23, hvac: 'optimal' } },
    { space_id: 3, name: 'Engineering Pod B', space_type: 'workspace', color: '#8b5cf6', x: 18, y: 10, z: 0, width: 20, length: 25, height: 3, rotation: 0, occupancy: 38, health: 100, metadata: { temp: 22, hvac: 'optimal' } },
    { space_id: 4, name: 'Server Core Alpha', space_type: 'server_room', color: '#ef4444', x: 0, y: 25, z: 0, width: 12, length: 10, height: 3.5, rotation: 0, occupancy: 2, health: 82, metadata: { temp: 18, hvac: 'critical' } },
    { space_id: 5, name: 'Executive Boardroom', space_type: 'conference_room', color: '#10b981', x: -20, y: -10, z: 0, width: 12, length: 15, height: 3.5, rotation: 0, occupancy: 8, health: 100, metadata: { temp: 21, hvac: 'optimal' } },
    { space_id: 6, name: 'Central Corridor', space_type: 'corridor', color: '#64748b', x: 0, y: 5, z: 0, width: 10, length: 30, height: 3, rotation: 0, occupancy: 5, health: 100, metadata: { temp: 22, hvac: 'optimal' } },
];

const TYPE_ICONS = {
    reception: Users, workspace: Network, server_room: Server, 
    conference_room: Users, corridor: Move, department: Layers
};

// --- R3F 3D COMPONENTS ---

// Individual Space Block
const SpaceBlock = ({ 
    space, isSelected, isEditMode, transformMode, 
    onSelect, onUpdateSpace, orbitControlsRef, isDark
}) => {
    const meshRef = useRef();
    const transformRef = useRef();

    // EXTREME SAFETY: Force everything into floats to prevent WebGL Context crash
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
        if (!meshRef.current) return;
        const obj = meshRef.current;
        
        // Extract new properties and enforce numeric types
        const newX = parseFloat(obj.position.x) || 0;
        const newY = parseFloat(obj.position.z) || 0; // DB Y maps to 3D Z
        const newZ = parseFloat(obj.position.y) - (h * parseFloat(obj.scale.y)) / 2;
        
        const newWidth = w * parseFloat(obj.scale.x);
        const newHeight = h * parseFloat(obj.scale.y);
        const newLength = l * parseFloat(obj.scale.z);
        const newRotation = parseFloat(obj.rotation.y) || 0;

        // Reset scale back to 1, and update actual dimensions to keep geometry clean
        obj.scale.set(1, 1, 1);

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
            ref={meshRef} 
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
                opacity={isSelected ? 0.9 : 0.6}
                roughness={0.2}
                metalness={0.1}
                clearcoat={isSelected ? 1 : 0}
            />
            <Edges scale={1} threshold={15} color={isSelected ? "#ffffff" : (isDark ? "#ffffff" : "#000000")} opacity={isSelected ? 0.8 : 0.2} />
            
            {/* HTML Label (only when not in intensive edit mode) */}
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

// Scene Wrapper
const DigitalTwinScene = ({ 
    spaces, selectedSpaceId, isEditMode, transformMode, 
    onSelectSpace, onUpdateSpace, setOrbitRef, isDark 
}) => {
    const orbitControlsRef = useRef();

    useEffect(() => {
        if (orbitControlsRef.current) {
            setOrbitRef(orbitControlsRef.current);
        }
    }, [setOrbitRef]);

    return (
        <>
            <OrbitControls 
                ref={orbitControlsRef}
                makeDefault 
                maxPolarAngle={Math.PI / 2 - 0.05} // Prevent going under the floor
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

            <Grid 
                infiniteGrid 
                fadeDistance={100} 
                sectionColor="#3b82f6" 
                cellColor="#64748b" 
                sectionSize={10} 
                cellSize={2} 
                position={[0, -0.01, 0]} 
            />
            
            <ContactShadows position={[0, 0, 0]} opacity={0.4} scale={100} blur={2} far={10} />

            <Bounds fit clip observe margin={1.2}>
                <Center position={[0, 0, 0]} disableY>
                    <group>
                        {spaces.map(space => (
                            <SpaceBlock 
                                key={space.space_id} 
                                space={space} 
                                isSelected={selectedSpaceId === space.space_id}
                                isEditMode={isEditMode}
                                transformMode={transformMode}
                                onSelect={onSelectSpace}
                                onUpdateSpace={onUpdateSpace}
                                orbitControlsRef={orbitControlsRef}
                                isDark={isDark}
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
    // Structural Data State
    const [buildings, setBuildings] = useState([]);
    const [activeBuilding, setActiveBuilding] = useState(null);
    const [floors, setFloors] = useState([]);
    const [activeFloor, setActiveFloor] = useState(null);
    const [spaces, setSpaces] = useState([]);
    
    // UI State
    const [isLoading, setIsLoading] = useState(true);
    const [searchQuery, setSearchQuery] = useState('');
    const [selectedSpaceId, setSelectedSpaceId] = useState(null);
    const [orbitRef, setOrbitRef] = useState(null);
    
    // Admin Edit Mode
    const [isEditMode, setIsEditMode] = useState(false);
    const [transformMode, setTransformMode] = useState('translate'); // translate, scale, rotate
    
    // Timeline State
    const [isPlaying, setIsPlaying] = useState(false);
    const [timeVal, setTimeVal] = useState(12); // 12:00 PM
    
    const apiUrl = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
    const authHeaders = { 'x-user-role': user.roleCode, 'x-org-id': user.orgId };

    // 1. Initial Load: Buildings & Floors
    useEffect(() => {
        const fetchInitialData = async () => {
            setIsLoading(true);
            try {
                const bldgRes = await fetch(`${apiUrl}/api/buildings${targetOrgId ? `?orgId=${targetOrgId}` : ''}`, { headers: authHeaders });
                if (bldgRes.ok) {
                    const bldgData = await bldgRes.json();
                    setBuildings(bldgData);
                    
                    if (bldgData.length > 0) {
                        setActiveBuilding(bldgData[0]);
                        // Auto-fetch floors for first building
                        const flrRes = await fetch(`${apiUrl}/api/floors/building/${bldgData[0].building_id}`, { headers: authHeaders });
                        if (flrRes.ok) {
                            const flrData = await flrRes.json();
                            setFloors(flrData);
                            if (flrData.length > 0) setActiveFloor(flrData[0]);
                        }
                    }
                }
            } catch (err) {
                console.error("Initialization error:", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchInitialData();
    }, [targetOrgId, user]);

    // 2. Fetch Spaces when Active Floor Changes
    useEffect(() => {
        const fetchSpaces = async () => {
            if (!activeFloor) return;
            try {
                const res = await fetch(`${apiUrl}/api/spaces?floorId=${activeFloor.id}`, { headers: authHeaders });
                if (res.ok) {
                    const data = await res.json();
                    // Extra safe array check
                    setSpaces(Array.isArray(data) && data.length > 0 ? data : MOCK_SPACES);
                } else {
                    setSpaces(MOCK_SPACES); // Fallback on route failure
                }
            } catch (err) {
                console.error("Space fetch error, using mocks:", err);
                setSpaces(MOCK_SPACES);
            }
            setSelectedSpaceId(null);
            setIsEditMode(false);
        };
        fetchSpaces();
    }, [activeFloor]);

    // Handlers
    const handleUpdateSpace = async (id, newProps) => {
        // Optimistic UI update
        setSpaces(prev => prev.map(s => s.space_id === id ? { ...s, ...newProps } : s));
        
        // Push to DB
        try {
            await fetch(`${apiUrl}/api/spaces/${id}`, {
                method: 'PUT',
                headers: { 'Content-Type': 'application/json', ...authHeaders },
                body: JSON.stringify(newProps)
            });
        } catch (err) {
            console.error("Failed to save space update:", err);
        }
    };

    const handleFocusSpace = (id) => {
        setSelectedSpaceId(id);
    };

    const selectedSpace = spaces.find(s => s.space_id === selectedSpaceId);

    // Derived KPIs
    const totalOccupancy = spaces.reduce((acc, s) => acc + (parseInt(s.occupancy) || 0), 0);
    const criticalSpaces = spaces.filter(s => (s.health ?? 100) < 90).length;
    const avgHealth = spaces.length ? Math.round(spaces.reduce((acc, s) => acc + (parseFloat(s.health) || 100), 0) / spaces.length) : 100;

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
            
            {/* 3D CANVAS (BACKGROUND) */}
            <div className="absolute inset-0">
                <Canvas shadows camera={{ position: [40, 50, 40], fov: 45 }}>
                    <Suspense fallback={null}>
                        <DigitalTwinScene 
                            spaces={spaces}
                            selectedSpaceId={selectedSpaceId}
                            isEditMode={isEditMode}
                            transformMode={transformMode}
                            onSelectSpace={handleFocusSpace}
                            onUpdateSpace={handleUpdateSpace}
                            setOrbitRef={setOrbitRef}
                            isDark={isDark}
                        />
                    </Suspense>
                </Canvas>
            </div>

            {/* TOP BAR / BREADCRUMBS */}
            <div className="absolute top-0 left-0 right-0 h-16 bg-gradient-to-b from-slate-950/80 to-transparent pointer-events-none z-10">
                <div className="flex items-center p-4 pointer-events-auto">
                    <button onClick={onBack} className="flex items-center text-sm text-slate-400 hover:text-white transition-colors bg-slate-900/50 px-3 py-1.5 rounded-full backdrop-blur-md border border-white/5">
                        <ArrowLeft className="h-4 w-4 mr-2" /> Modules
                    </button>
                    <div className="mx-4 h-4 w-px bg-slate-700"></div>
                    <div className="flex items-center space-x-2 bg-slate-900/50 px-4 py-1.5 rounded-full backdrop-blur-md border border-white/5">
                        <Building2 className="h-4 w-4 text-blue-400" />
                        <span className="text-sm font-bold">{activeBuilding?.building_name}</span>
                        <span className="text-slate-500">/</span>
                        <span className="text-sm font-medium text-slate-300">{activeFloor?.name || 'No Floor Selected'}</span>
                    </div>
                </div>
            </div>

            {/* LEFT PANEL: HIERARCHY & KPI */}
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

                {/* Floor Selector */}
                <div className="px-5 py-3 border-b border-white/5 bg-slate-950/30">
                    <p className="text-xs font-bold text-slate-500 mb-2 uppercase tracking-wider">Active Floor Level</p>
                    <div className="flex space-x-2 overflow-x-auto hide-scrollbar pb-1">
                        {floors.map(f => (
                            <button 
                                key={f.id} onClick={() => setActiveFloor(f)}
                                className={`shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${activeFloor?.id === f.id ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/30' : 'bg-slate-800 text-slate-400 hover:bg-slate-700'}`}
                            >
                                {f.short_name}
                            </button>
                        ))}
                    </div>
                </div>

                {/* Space List */}
                <div className="flex-1 overflow-y-auto p-3 space-y-1 custom-scrollbar">
                    <div className="relative mb-3 px-2">
                        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-500" />
                        <input 
                            type="text" placeholder="Search spaces..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)}
                            className="w-full bg-slate-800/50 border border-white/5 rounded-lg pl-9 pr-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-blue-500 transition-colors placeholder-slate-500"
                        />
                    </div>
                    
                    {spaces.filter(s => s.name.toLowerCase().includes(searchQuery.toLowerCase())).map(space => {
                        const Icon = TYPE_ICONS[space.space_type] || Building2;
                        const isSelected = selectedSpaceId === space.space_id;
                        const isAlert = (space.health ?? 100) < 90;

                        return (
                            <button 
                                key={space.space_id} onClick={() => handleFocusSpace(space.space_id)}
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
                        {/* Header */}
                        <div className="p-5 border-b border-white/5 bg-slate-950/30 relative">
                            <button onClick={() => setSelectedSpaceId(null)} className="absolute top-4 right-4 text-slate-500 hover:text-white transition-colors">
                                <X className="w-5 h-5" />
                            </button>
                            <div className="flex items-center space-x-2 mb-2">
                                <div className="w-3 h-3 rounded-full shadow-lg" style={{ backgroundColor: selectedSpace.color || '#3b82f6' }}></div>
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">ID: {selectedSpace.space_id}</span>
                            </div>
                            <h2 className="text-xl font-black text-white">{selectedSpace.name}</h2>
                            <p className="text-xs text-slate-400 capitalize mt-0.5">{selectedSpace.space_type.replace('_', ' ')}</p>
                        </div>

                        <div className="flex-1 overflow-y-auto p-5 custom-scrollbar space-y-6">
                            
                            {/* Admin Controls */}
                            {['PA', 'SA', 'BM', 'CEO'].includes(user.roleCode) && (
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

            {/* BOTTOM PANEL: TIMELINE & CONTROLS */}
            <div className="absolute bottom-6 left-1/2 -translate-x-1/2 w-[600px] max-w-[90vw] bg-slate-900/80 backdrop-blur-xl rounded-2xl border border-white/10 shadow-2xl flex items-center p-3 z-20">
                <div className="flex space-x-2 mr-4 pr-4 border-r border-slate-700">
                    <button onClick={() => setIsPlaying(!isPlaying)} className={`p-2.5 rounded-full transition-colors ${isPlaying ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}>
                        {isPlaying ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5 pl-0.5" />}
                    </button>
                </div>
                
                <div className="flex-1 flex flex-col justify-center">
                    <div className="flex justify-between items-end mb-1">
                        <span className="text-xs font-bold text-slate-400 uppercase tracking-widest">Time Simulator</span>
                        <span className="text-sm font-mono text-blue-400 font-bold">
                            {Math.floor(timeVal)}:{(timeVal % 1 * 60).toFixed(0).padStart(2, '0')}
                        </span>
                    </div>
                    <input 
                        type="range" min="0" max="24" step="0.5" 
                        value={timeVal} onChange={(e) => setTimeVal(parseFloat(e.target.value))}
                        className="w-full h-1.5 bg-slate-800 rounded-full appearance-none cursor-pointer accent-blue-500"
                    />
                    <div className="flex justify-between text-[9px] text-slate-600 mt-1 font-mono">
                        <span>00:00</span><span>06:00</span><span>12:00</span><span>18:00</span><span>24:00</span>
                    </div>
                </div>

                <div className="ml-4 pl-4 border-l border-slate-700 flex space-x-2">
                    <button className="p-2 text-slate-400 hover:text-white transition-colors"><Settings className="w-5 h-5" /></button>
                    <button className="p-2 text-slate-400 hover:text-white transition-colors"><Maximize className="w-5 h-5" /></button>
                </div>
            </div>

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