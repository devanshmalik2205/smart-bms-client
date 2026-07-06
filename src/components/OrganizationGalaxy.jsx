import React, { useState, useEffect, useMemo, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
    Network, ArrowLeft, ZoomIn, ZoomOut, Maximize, 
    Mail, Phone, Laptop, ShieldCheck, 
    X, Server, MonitorSmartphone, Key, Building2, MapPin, 
    Layers, Globe, Users, Command, MessageSquare,
    Plus, Minus, UnfoldVertical, FoldVertical
} from 'lucide-react';

// --- FALLBACK DATA ---
const FALLBACK_EMPLOYEES = [
    { employee_id: 14, first_name: 'Amit', last_name: 'Malhotra', designation: 'Super Administrator', department_name: 'Operations', manager_id: null, email: 'admin@smartbms.com', phone: '+91-9811001014', organization_name: 'SmartBMS Global', branch_name: 'HQ Campus', building_name: 'Alpha Tower', floor_name: 'Penthouse' },
    { employee_id: 1, first_name: 'Rajesh', last_name: 'Sharma', designation: 'HR Director', department_name: 'Human Resources', manager_id: 14, email: 'rajesh.sharma@techpark.com', phone: '+91-9811001001', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block A', floor_name: 'Floor 2' },
    { employee_id: 2, first_name: 'Priya', last_name: 'Mehta', designation: 'Engineering Head', department_name: 'Engineering', manager_id: 14, email: 'priya.mehta@techpark.com', phone: '+91-9811001002', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block B', floor_name: 'Floor 4' },
    { employee_id: 3, first_name: 'Vikram', last_name: 'Singh', designation: 'Finance Head', department_name: 'Finance', manager_id: 14, email: 'vikram.singh@techpark.com', phone: '+91-9811001003', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block A', floor_name: 'Floor 1' },
    { employee_id: 4, first_name: 'Ananya', last_name: 'Gupta', designation: 'Facilities Manager', department_name: 'Facilities', manager_id: 14, email: 'ananya.gupta@techpark.com', phone: '+91-9811001004', organization_name: 'TechPark Holdings', branch_name: 'South India', building_name: 'Cyber Park', floor_name: 'Ground Floor' },
    { employee_id: 12, first_name: 'Pooja', last_name: 'Bhatia', designation: 'Ops Manager', department_name: 'Operations', manager_id: 14, email: 'pooja.bhatia@techpark.com', phone: '+91-9811001012', organization_name: 'TechPark Holdings', branch_name: 'South India', building_name: 'Cyber Park', floor_name: 'Floor 1' },
    { employee_id: 13, first_name: 'Aditya', last_name: 'Chopra', designation: 'Residential Manager', department_name: 'Residential Management', manager_id: 14, email: 'aditya.chopra@greenview.com', phone: '+91-9811001013', organization_name: 'Greenview Residences', branch_name: 'Europe', building_name: 'Central Hub', floor_name: 'Floor 10' },
    { employee_id: 5, first_name: 'Kavya', last_name: 'Nair', designation: 'HR Manager', department_name: 'Human Resources', manager_id: 1, email: 'kavya.nair@techpark.com', phone: '+91-9811001005', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block A', floor_name: 'Floor 2' },
    { employee_id: 18, first_name: 'Nisha', last_name: 'Arora', designation: 'HR Executive', department_name: 'Human Resources', manager_id: 5, email: 'nisha.arora@techpark.com', phone: '+91-9811001018', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block A', floor_name: 'Floor 2' },
    { employee_id: 6, first_name: 'Arjun', last_name: 'Verma', designation: 'Tech Lead', department_name: 'Engineering', manager_id: 2, email: 'arjun.verma@techpark.com', phone: '+91-9811001006', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block B', floor_name: 'Floor 4' },
    { employee_id: 7, first_name: 'Sneha', last_name: 'Iyer', designation: 'Software Engineer', department_name: 'Engineering', manager_id: 6, email: 'sneha.iyer@techpark.com', phone: '+91-9811001007', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block B', floor_name: 'Floor 4' },
    { employee_id: 8, first_name: 'Rohan', last_name: 'Das', designation: 'Software Engineer', department_name: 'Engineering', manager_id: 6, email: 'rohan.das@techpark.com', phone: '+91-9811001008', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block B', floor_name: 'Floor 4' },
    { employee_id: 16, first_name: 'Neha', last_name: 'Kapoor', designation: 'Frontend Developer', department_name: 'Engineering', manager_id: 6, email: 'neha.kapoor@techpark.com', phone: '+91-9811001016', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block B', floor_name: 'Floor 5' },
    { employee_id: 17, first_name: 'Rahul', last_name: 'Khanna', designation: 'Backend Developer', department_name: 'Engineering', manager_id: 6, email: 'rahul.khanna@techpark.com', phone: '+91-9811001017', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block B', floor_name: 'Floor 5' },
    { employee_id: 9, first_name: 'Meera', last_name: 'Joshi', designation: 'Accountant', department_name: 'Finance', manager_id: 3, email: 'meera.joshi@techpark.com', phone: '+91-9811001009', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block A', floor_name: 'Floor 1' },
    { employee_id: 21, first_name: 'Manish', last_name: 'Agarwal', designation: 'Financial Analyst', department_name: 'Finance', manager_id: 3, email: 'manish.agarwal@techpark.com', phone: '+91-9811001021', organization_name: 'TechPark Holdings', branch_name: 'North India', building_name: 'Block A', floor_name: 'Floor 1' },
    { employee_id: 10, first_name: 'Suresh', last_name: 'Kumar', designation: 'Maintenance Tech', department_name: 'Facilities', manager_id: 4, email: 'suresh.kumar@techpark.com', phone: '+91-9811001010', organization_name: 'TechPark Holdings', branch_name: 'South India', building_name: 'Cyber Park', floor_name: 'Basement' },
    { employee_id: 11, first_name: 'Deepak', last_name: 'Rawat', designation: 'Security Officer', department_name: 'Facilities', manager_id: 4, email: 'deepak.rawat@techpark.com', phone: '+91-9811001011', organization_name: 'TechPark Holdings', branch_name: 'South India', building_name: 'Cyber Park', floor_name: 'Ground Floor' },
    { employee_id: 19, first_name: 'Ritesh', last_name: 'Yadav', designation: 'Maintenance Engineer', department_name: 'Facilities', manager_id: 4, email: 'ritesh.yadav@techpark.com', phone: '+91-9811001019', organization_name: 'Greenview Residences', branch_name: 'Europe', building_name: 'Central Hub', floor_name: 'Basement' },
    { employee_id: 20, first_name: 'Shruti', last_name: 'Gupta', designation: 'Operations Executive', department_name: 'Operations', manager_id: 12, email: 'shruti.gupta@techpark.com', phone: '+91-9811001020', organization_name: 'TechPark Holdings', branch_name: 'South India', building_name: 'Cyber Park', floor_name: 'Floor 1' }
];

const FALLBACK_ASSETS = [
    { asset_id: 1, assigned_employee_id: 7, asset_name: 'Dell XPS 15 9520', asset_type: 'Laptop' },
    { asset_id: 3, assigned_employee_id: 6, asset_name: 'ThinkPad X1 Carbon Gen 10', asset_type: 'Laptop' },
    { asset_id: 2, assigned_employee_id: 8, asset_name: 'MacBook Pro 14 M1', asset_type: 'Laptop' },
    { asset_id: 9, assigned_employee_id: 11, asset_name: 'HP EliteBook 840 G8', asset_type: 'Laptop' },
    { asset_id: 11, assigned_employee_id: 14, asset_name: 'Admin Workstation Titan', asset_type: 'Desktop' },
    { asset_id: 12, assigned_employee_id: 4, asset_name: 'Facility Master Keys', asset_type: 'Security' }
];

const FALLBACK_PAYROLL = [
    { employee_id: 14, basic_salary: 150000, bonus: 20000, deductions: 12000, net_salary: 158000 },
    { employee_id: 1, basic_salary: 95000, bonus: 5000, deductions: 8000, net_salary: 92000 },
    { employee_id: 2, basic_salary: 110000, bonus: 8000, deductions: 10000, net_salary: 108000 },
    { employee_id: 6, basic_salary: 85000, bonus: 4000, deductions: 7200, net_salary: 81800 },
    { employee_id: 8, basic_salary: 60000, bonus: 1500, deductions: 5000, net_salary: 56500 }
];

// --- UTILS ---
const formatCurrency = (val) => {
    if (val === null || val === undefined) return '0';
    // Strip everything except numbers and decimals to prevent double symbols or formatting errors
    const num = parseFloat(String(val).replace(/[^0-9.-]+/g, ""));
    return isNaN(num) ? '0' : num.toLocaleString('en-IN');
};

const getProfileColor = (firstName, lastName) => {
    const str = (firstName || '') + (lastName || '');
    let hash = 0;
    for (let i = 0; i < str.length; i++) hash = str.charCodeAt(i) + ((hash << 5) - hash);
    const colors = [
        'from-blue-500 to-indigo-600', 'from-emerald-400 to-teal-600',
        'from-rose-400 to-pink-600', 'from-amber-400 to-orange-500',
        'from-purple-500 to-fuchsia-600', 'from-cyan-400 to-blue-500',
        'from-lime-500 to-emerald-600', 'from-red-500 to-rose-600',
        'from-violet-500 to-purple-600', 'from-sky-400 to-blue-600'
    ];
    return colors[Math.abs(hash) % colors.length];
};

const getAssetIcon = (type) => {
    const t = type.toLowerCase();
    if (t.includes('laptop') || t.includes('desktop')) return Laptop;
    if (t.includes('server')) return Server;
    if (t.includes('security')) return Key;
    return MonitorSmartphone;
};

// --- RADIAL CENTRIC ALGORITHMS ---
const calculateLeafCounts = (node, collapsedNodes) => {
    const nodeId = node.id || node.employee_id;
    node._hasChildren = node.children && node.children.length > 0;
    
    if (!node._hasChildren || collapsedNodes.has(nodeId)) {
        node.leafCount = 1;
    } else {
        node.leafCount = node.children.reduce((sum, child) => sum + calculateLeafCounts(child, collapsedNodes), 0);
    }
    return node.leafCount;
};

const assignRadialPositions = (node, angleStart, angleEnd, radius, levelRadiusStep, collapsedNodes, depth = 0) => {
    node.depth = depth;
    
    if (depth === 0) {
        node.x = 0;
        node.y = 0;
    } else {
        const midAngle = (angleStart + angleEnd) / 2;
        node.x = radius * Math.cos(midAngle);
        node.y = radius * Math.sin(midAngle);
    }

    const nodeId = node.id || node.employee_id;
    if (node._hasChildren && !collapsedNodes.has(nodeId)) {
        let currentAngle = angleStart;
        const childRadius = depth === 0 ? levelRadiusStep : radius + levelRadiusStep;
        
        node.children.forEach(child => {
            const childSweep = (child.leafCount / node.leafCount) * (angleEnd - angleStart);
            assignRadialPositions(child, currentAngle, currentAngle + childSweep, childRadius, levelRadiusStep, collapsedNodes, depth + 1);
            currentAngle += childSweep;
        });
    }
};

const flattenNodes = (node, collapsedNodes, nodes = [], links = []) => {
    nodes.push(node);
    const nodeId = node.id || node.employee_id;
    if (node._hasChildren && !collapsedNodes.has(nodeId)) {
        node.children.forEach(child => {
            links.push({ source: node, target: child });
            flattenNodes(child, collapsedNodes, nodes, links);
        });
    }
    return { nodes, links };
};

// --- MAIN COMPONENT ---
export default function OrganizationGalaxy({ user, onBack, isDark, onMessageUser }) {
    const API_BASE = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000';
    
    const [employees, setEmployees] = useState(FALLBACK_EMPLOYEES);
    const [assets, setAssets] = useState(FALLBACK_ASSETS);
    const [payrolls, setPayrolls] = useState(FALLBACK_PAYROLL);
    
    const [selectedNode, setSelectedNode] = useState(null);
    const [scale, setScale] = useState(1);
    const containerRef = useRef(null);

    const [collapsedNodes, setCollapsedNodes] = useState(new Set());
    const [showIntro, setShowIntro] = useState(true);
    const [isMobile, setIsMobile] = useState(false);
    
    const initialCentered = useRef(false);
    const scaleRef = useRef(1);

    const isPA = !user || user?.email === 'admin@smartbms.com' || user?.roleCode === 'PA';
    const isSA = user?.roleCode === 'SA' || user?.roleCode === 'CEO';
    const isEmp = user && !isPA && !isSA;
    const canViewPayroll = isPA || isSA || user?.roleCode === 'HR';

    useEffect(() => {
        const handleResize = () => setIsMobile(window.innerWidth < 640);
        handleResize();
        window.addEventListener('resize', handleResize);
        return () => window.removeEventListener('resize', handleResize);
    }, []);

    useEffect(() => {
        const timer = setTimeout(() => setShowIntro(false), 2500);
        return () => clearTimeout(timer);
    }, []);

    useEffect(() => {
        const fetchGalaxyData = async () => {
            const headers = { 'Content-Type': 'application/json', 'x-user-role': user?.roleCode || 'PA', 'x-org-id': String(user?.orgId || 1) };
            try {
                const [empRes, assetRes, payRes] = await Promise.allSettled([
                    fetch(`${API_BASE}/api/employees`, { headers }),
                    fetch(`${API_BASE}/api/assets`, { headers }),
                    fetch(`${API_BASE}/api/payroll`, { headers })
                ]);
                if (empRes.status === 'fulfilled' && empRes.value.ok) setEmployees(await empRes.value.json() || FALLBACK_EMPLOYEES);
                if (assetRes.status === 'fulfilled' && assetRes.value.ok) setAssets(await assetRes.value.json() || FALLBACK_ASSETS);
                if (payRes.status === 'fulfilled' && payRes.value.ok) setPayrolls(await payRes.value.json() || FALLBACK_PAYROLL);
            } catch (error) {
                console.warn("Backend unavailable. Initializing Galaxy with Backup DB.");
            }
        };
        fetchGalaxyData();
    }, [user, API_BASE]);

    const galaxyData = useMemo(() => {
        if (!employees || employees.length === 0) return { nodes: [], links: [] };

        let relevantEmployees = employees;

        if (!isPA) {
            const userOrgName = user?.organization_name || user?.organisation_name || 'TechPark Holdings';
            const userOrgId = user?.orgId || user?.organisation_id || user?.organization_id;
            
            relevantEmployees = employees.filter(e => 
                (userOrgId && e.organization_id === userOrgId) || 
                (!userOrgId && e.organization_name === userOrgName)
            );

            if (isEmp) {
                const currentUserId = user?.id || user?.employeeId || user?.employee_id || user?.userId || 7; 
                const me = relevantEmployees.find(e => e.employee_id === currentUserId);
                
                if (me) {
                    const lineage = new Set([me.employee_id]);
                    let curr = me;
                    while (curr.manager_id) {
                        lineage.add(curr.manager_id);
                        curr = relevantEmployees.find(e => e.employee_id === curr.manager_id);
                        if (!curr) break;
                    }
                    relevantEmployees.forEach(e => {
                        if (e.manager_id === me.employee_id) lineage.add(e.employee_id);
                    });
                    relevantEmployees = relevantEmployees.filter(e => lineage.has(e.employee_id));
                }
            }
        }

        const empMap = new Map(relevantEmployees.map(e => [e.employee_id, { ...e, children: [], type: 'employee' }]));
        const orgRoots = [];

        relevantEmployees.forEach(emp => {
            const node = empMap.get(emp.employee_id);
            const managerNode = empMap.get(emp.manager_id);
            if (managerNode && managerNode.organization_name === node.organization_name) {
                managerNode.children.push(node);
                node.parent = managerNode;
            } else {
                orgRoots.push(node);
            }
        });

        let mainRoot;
        const orgGroups = {};

        if (isPA) {
            mainRoot = { id: 'global_cmd', type: 'global_node', name: 'Smart BMS', children: [], isCenter: true };
            orgRoots.forEach(root => {
                if (root.role_code === 'PA' || root.organization_name === 'SmartBMS Global') {
                    mainRoot.children.push(root);
                    root.parent = mainRoot;
                } else {
                    const orgName = root.organization_name || root.organisation_name || 'Unassigned Network';
                    if (!orgGroups[orgName]) {
                        orgGroups[orgName] = { id: `org_${orgName}`, type: 'organization', name: orgName, children: [], isCenter: false };
                        mainRoot.children.push(orgGroups[orgName]);
                        orgGroups[orgName].parent = mainRoot;
                    }
                    orgGroups[orgName].children.push(root);
                    root.parent = orgGroups[orgName];
                }
            });
        } else {
            if (orgRoots.length === 1) {
                mainRoot = orgRoots[0];
                mainRoot.isCenter = true;
            } else if (orgRoots.length > 1) {
                mainRoot = {
                    id: `org_center`, type: 'organization', name: relevantEmployees[0]?.organization_name || 'Organization',
                    children: orgRoots, isCenter: true
                };
                orgRoots.forEach(o => o.parent = mainRoot);
            } else {
                return { nodes: [], links: [] };
            }
        }

        calculateLeafCounts(mainRoot, collapsedNodes);
        assignRadialPositions(mainRoot, 0, 2 * Math.PI, 0, 250, collapsedNodes); // Reduced from 350 to 250 for tighter grouping & performance
        
        const flattened = flattenNodes(mainRoot, collapsedNodes);
        return { nodes: flattened.nodes, links: flattened.links, mainRoot };
    }, [employees, user, isPA, isSA, isEmp, collapsedNodes]);

    const [isDragging, setIsDragging] = useState(false);
    const [startPos, setStartPos] = useState({ x: 0, y: 0 });
    const [scrollPos, setScrollPos] = useState({ left: 0, top: 0 });

    const handleMouseDown = (e) => {
        if (!containerRef.current) return;
        setIsDragging(true);
        setStartPos({ x: e.pageX, y: e.pageY });
        setScrollPos({ left: containerRef.current.scrollLeft, top: containerRef.current.scrollTop });
    };

    const handleMouseMove = (e) => {
        if (!isDragging || !containerRef.current) return;
        e.preventDefault();
        containerRef.current.scrollLeft = scrollPos.left - (e.pageX - startPos.x); // Smooth 1:1 desktop pan
        containerRef.current.scrollTop = scrollPos.top - (e.pageY - startPos.y);
    };
    const handleMouseUp = () => setIsDragging(false);

    useEffect(() => {
        scaleRef.current = scale;
    }, [scale]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        const handleWheel = (e) => {
            e.preventDefault();
            const zoomSensitivity = e.ctrlKey ? 0.01 : 0.0025; // Better support for trackpad pinch vs mouse scroll
            const delta = -e.deltaY * zoomSensitivity;
            setScale(s => Math.min(Math.max(s + delta, 0.15), 3)); 
        };

        let initialDist = 0;
        let initialScale = 1;

        const handleTouchStart = (e) => {
            if (e.touches.length === 2) {
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                initialDist = Math.sqrt(dx * dx + dy * dy);
                initialScale = scaleRef.current;
            }
        };

        const handleTouchMove = (e) => {
            if (e.touches.length === 2) {
                e.preventDefault(); // Prevent native browser zoom
                const dx = e.touches[0].clientX - e.touches[1].clientX;
                const dy = e.touches[0].clientY - e.touches[1].clientY;
                const dist = Math.sqrt(dx * dx + dy * dy);
                const delta = dist / initialDist;
                setScale(Math.min(Math.max(initialScale * delta, 0.15), 3));
            }
            // 1-finger touch is inherently handled by native browser scroll on 'overflow-auto' for absolute zero lag panning.
        };

        container.addEventListener('wheel', handleWheel, { passive: false });
        container.addEventListener('touchstart', handleTouchStart, { passive: false });
        container.addEventListener('touchmove', handleTouchMove, { passive: false });

        return () => {
            container.removeEventListener('wheel', handleWheel);
            container.removeEventListener('touchstart', handleTouchStart);
            container.removeEventListener('touchmove', handleTouchMove);
        };
    }, []);

    const GALAXY_SIZE = 4000;
    const CENTER_COORD = GALAXY_SIZE / 2;

    const centerTree = () => {
        if (containerRef.current) {
            const container = containerRef.current;
            container.scrollTo({
                left: (GALAXY_SIZE - container.clientWidth) / 2,
                top: (GALAXY_SIZE - container.clientHeight) / 2,
                behavior: 'auto' // Instant snap for initial load
            });
        }
    };

    const focusOnNode = (nodeId) => {
        setTimeout(() => {
            const el = document.getElementById(`galaxy-node-${nodeId}`);
            if (el) {
                el.scrollIntoView({ behavior: 'smooth', block: 'center', inline: 'center' });
            }
        }, 100);
    };

    // Center ONLY on initial load to prevent jarring jumps during state changes
    useEffect(() => {
        if (!initialCentered.current && galaxyData.nodes.length > 0) {
            setTimeout(centerTree, 100);
            initialCentered.current = true;
        }
    }, [galaxyData.nodes]);

    // --- Side Panel Aggregations & Lookups ---
    const activeAssets = useMemo(() => selectedNode?.type === 'employee' ? assets.filter(a => a.assigned_employee_id === selectedNode.employee_id) : [], [selectedNode, assets]);
    const activePayroll = useMemo(() => selectedNode?.type === 'employee' ? payrolls.find(p => p.employee_id === selectedNode.employee_id) : null, [selectedNode, payrolls]);

    const aggregatedStats = useMemo(() => {
        if (!selectedNode || selectedNode.type === 'employee') return null;
        let totalEmps = 0; let totalPayroll = 0; let totalAssets = 0;
        
        const aggregate = (node) => {
            if (node.type === 'employee') {
                totalEmps++;
                const pay = payrolls.find(p => p.employee_id === node.employee_id);
                if (pay) {
                    // Safe numeric extraction to prevent string concatenation
                    totalPayroll += parseFloat(String(pay.net_salary).replace(/[^0-9.-]+/g, "")) || 0;
                }
                totalAssets += assets.filter(a => a.assigned_employee_id === node.employee_id).length;
            }
            if (node.children) node.children.forEach(aggregate);
        };
        
        aggregate(selectedNode);
        return { totalEmps, totalPayroll, totalAssets };
    }, [selectedNode, payrolls, assets]);

    const panelVariants = {
        hidden: isMobile ? { y: '100%', x: 0 } : { x: '100%', y: 0 },
        visible: isMobile ? { y: 0, x: 0 } : { x: 0, y: 0 },
    };

    return (
        <div className={`relative flex flex-col h-[calc(100vh-4rem)] -m-4 sm:-m-6 lg:-m-8 transition-colors duration-500 font-sans selection:bg-indigo-500/30 overflow-hidden ${isDark ? 'bg-[#030712] text-slate-100' : 'bg-slate-50 text-slate-900'}`}>

            {/* Background Aesthetic */}
            <div className="absolute inset-0 pointer-events-none opacity-[0.15] dark:opacity-[0.05] bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAiIGhlaWdodD0iNDAiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+PGNpcmNsZSBjeD0iMSIgY3k9IjEiIHI9IjEiIGZpbGw9InJnYmEoMTUwLCAxNTAsIDE1MCwgMC4xKSIvPjwvc3ZnPg==')]" />
            <div className={`absolute top-[-10%] left-[20%] w-[50%] h-[50%] rounded-full blur-[140px] pointer-events-none transition-colors duration-1000 ${isDark ? 'bg-indigo-900/30' : 'bg-indigo-200/50'}`} />
            <div className={`absolute bottom-[-20%] right-[10%] w-[40%] h-[40%] rounded-full blur-[120px] pointer-events-none transition-colors duration-1000 ${isDark ? 'bg-blue-900/20' : 'bg-sky-200/40'}`} />
            
            {/* Overlay UI: Header */}
            <div className="absolute top-6 left-6 z-30 pointer-events-none">
                <div className="pointer-events-auto">
                    <button onClick={onBack} className="flex items-center gap-2 text-xs sm:text-sm font-bold text-slate-500 hover:text-indigo-600 dark:text-slate-400 dark:hover:text-indigo-400 transition-colors mb-4 px-3 py-1.5 rounded-full bg-white/50 dark:bg-slate-900/50 backdrop-blur-sm border border-slate-200 dark:border-slate-800 shadow-sm">
                        <ArrowLeft size={16} /> Dashboard
                    </button>
                    <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-3 drop-shadow-md">
                        <Command className="text-indigo-500" size={32}/>
                        {isPA ? 'Global Network Matrix' : 'Organization Chart'}
                    </h1>
                    <AnimatePresence>
                        {showIntro && (
                            <motion.p 
                                initial={{ opacity: 1, y: 0 }}
                                animate={{ opacity: 1, y: 0 }}
                                exit={{ opacity: 0, y: -10, transition: { duration: 0.5 } }}
                                className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-2 max-w-[420px] drop-shadow-sm font-medium bg-white/40 dark:bg-slate-900/40 p-3.5 rounded-2xl backdrop-blur-sm border border-slate-200/50 dark:border-slate-800/50"
                            >
                                {isPA ? 'Visualizing the entire Smart BMS platform infrastructure.' : isSA ? 'Viewing your organization hierarchy.' : 'Viewing your lineage and direct reports.'} Scroll wheel to Zoom. Click and Drag to Pan.
                            </motion.p>
                        )}
                    </AnimatePresence>
                </div>
            </div>

            {/* Overlay UI: Zoom Controls */}
            <div className="absolute bottom-8 right-8 z-30 flex flex-col gap-1 bg-white/80 dark:bg-slate-800/80 backdrop-blur-xl p-2 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-700 pointer-events-auto">
                <button 
                    onClick={() => {
                        if (collapsedNodes.size > 0) {
                            setCollapsedNodes(new Set()); // Expand All
                        } else {
                            const allIds = new Set();
                            const traverse = (node) => {
                                if (node._hasChildren) {
                                    allIds.add(node.id || node.employee_id);
                                    node.children.forEach(traverse);
                                }
                            };
                            if (galaxyData.mainRoot) traverse(galaxyData.mainRoot);
                            setCollapsedNodes(allIds); // Collapse All
                        }
                    }} 
                    className="p-3 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all font-bold"
                    title={collapsedNodes.size > 0 ? "Expand All" : "Collapse All"}
                >
                    {collapsedNodes.size > 0 ? <UnfoldVertical size={20}/> : <FoldVertical size={20}/>}
                </button>
                <div className="w-full h-[1px] bg-slate-200 dark:bg-slate-700 my-0.5"></div>
                <button onClick={() => setScale(s => Math.min(s + 0.15, 3))} className="p-3 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all font-bold"><ZoomIn size={20}/></button>
                <div className="w-full h-[1px] bg-slate-200 dark:bg-slate-700 my-0.5"></div>
                <button onClick={() => setScale(s => Math.max(s - 0.15, 0.15))} className="p-3 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all font-bold"><ZoomOut size={20}/></button>
                <div className="w-full h-[1px] bg-slate-200 dark:bg-slate-700 my-0.5"></div>
                <button onClick={() => { setScale(1); centerTree(); }} className="p-3 text-slate-600 dark:text-slate-300 hover:bg-indigo-50 dark:hover:bg-indigo-500/20 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-xl transition-all font-bold"><Maximize size={20}/></button>
            </div>

            {/* Interactive Pannable Canvas */}
            <div 
                ref={containerRef}
                className={`w-full h-full overflow-auto scrollbar-hide z-10 ${isDragging ? 'cursor-grabbing' : 'cursor-grab'}`}
                onMouseDown={handleMouseDown} onMouseUp={handleMouseUp} onMouseLeave={handleMouseUp} onMouseMove={handleMouseMove}
            >
                <div 
                    style={{ width: GALAXY_SIZE, height: GALAXY_SIZE, transform: `scale(${scale})`, transformOrigin: 'center', willChange: 'transform', transition: isDragging ? 'none' : 'transform 0.1s ease-out' }} 
                    className="relative"
                    onClick={() => setSelectedNode(null)}
                >
                    
                    {/* Unified SVG Layer for High Rendering Performance */}
                    <svg className="absolute inset-0 w-full h-full pointer-events-none z-0">
                        {/* Background Orbital Rings */}
                        <g opacity={isDark ? "0.05" : "0.08"}>
                            {[250, 500, 750, 1000, 1250, 1500].map((r, i) => (
                                <circle key={`ring-${i}`} cx={CENTER_COORD} cy={CENTER_COORD} r={r} fill="none" stroke="#6366f1" strokeWidth="3" strokeDasharray="12 12" />
                            ))}
                        </g>

                        {/* Link Layer */}
                        <g transform={`translate(${CENTER_COORD}, ${CENTER_COORD})`}>
                            {galaxyData.links.map((link, idx) => (
                                <line 
                                    key={idx} 
                                    x1={link.source.x} y1={link.source.y} 
                                    x2={link.target.x} y2={link.target.y} 
                                    stroke={isDark ? "rgba(99, 102, 241, 0.3)" : "rgba(99, 102, 241, 0.45)"} 
                                    strokeWidth={link.source.isCenter ? 4 : (link.source.type === 'organization' ? 2.5 : 1.5)} 
                                />
                            ))}
                        </g>
                    </svg>

                    {/* Node Render Layer */}
                    {galaxyData.nodes.map((node) => {
                        const isGlobal = node.type === 'global_node';
                        const isCenter = node.isCenter;
                        const isOrgNode = node.type === 'organization';
                        const nodeId = node.id || node.employee_id;
                        const isSelected = selectedNode?.id === nodeId || selectedNode?.employee_id === nodeId;
                        const isCollapsed = collapsedNodes.has(nodeId);
                        
                        // Dynamic sizing based on type/depth (Adjusted for 4000px canvas)
                        let bubbleSize = 55;
                        if (isGlobal) bubbleSize = 110; 
                        else if (isOrgNode) bubbleSize = 85; 
                        else if (isCenter) bubbleSize = 75; 
                        else if (node.depth === (isPA ? 2 : 1)) bubbleSize = 65; 

                        return (
                            <div 
                                id={`galaxy-node-${nodeId}`}
                                key={nodeId}
                                style={{ left: CENTER_COORD + node.x, top: CENTER_COORD + node.y, transform: 'translate(-50%, -50%)' }}
                                className={`absolute flex flex-col items-center justify-center group z-20 ${isSelected ? 'z-30' : ''}`}
                            >
                                {/* Bubble Container */}
                                <div className="relative">
                                    <div 
                                        onClick={(e) => { e.stopPropagation(); setSelectedNode(node); focusOnNode(nodeId); }}
                                        style={{ width: bubbleSize, height: bubbleSize }}
                                        className={`rounded-full shadow-lg border-4 flex items-center justify-center transition-all duration-300 cursor-pointer group-hover:scale-110 group-hover:shadow-[0_0_30px_rgba(99,102,241,0.5)]
                                            ${isSelected ? 'ring-[6px] ring-indigo-500/40 scale-110' : ''}
                                            ${isGlobal ? 'bg-slate-900 border-indigo-500 shadow-indigo-500/30' : 
                                              isOrgNode ? 'bg-indigo-600 border-white dark:border-slate-800' :
                                              `bg-gradient-to-br ${getProfileColor(node.first_name, node.last_name)} border-white dark:border-slate-900`
                                            }
                                        `}
                                    >
                                        {isGlobal ? (
                                            <Network className="text-indigo-400" size={bubbleSize * 0.45} />
                                        ) : isOrgNode ? (
                                            <Building2 className="text-white" size={bubbleSize * 0.45} />
                                        ) : (
                                            <span className="text-white font-black tracking-wide select-none drop-shadow-md" style={{ fontSize: bubbleSize * 0.35 }}>
                                                {node.first_name.charAt(0)}{node.last_name.charAt(0)}
                                            </span>
                                        )}
                                    </div>

                                    {/* Expand/Collapse Toggle Button */}
                                    {node._hasChildren && (
                                        <button
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setCollapsedNodes(prev => {
                                                    const next = new Set(prev);
                                                    if (next.has(nodeId)) next.delete(nodeId);
                                                    else next.add(nodeId);
                                                    return next;
                                                });
                                                focusOnNode(nodeId);
                                            }}
                                            className={`absolute -right-3 top-1/2 -translate-y-1/2 z-40 p-1.5 rounded-full shadow-md border-2 transition-all cursor-pointer ${isDark ? 'bg-slate-800 border-slate-700 text-white hover:bg-slate-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'}`}
                                            title={isCollapsed ? "Expand Group" : "Collapse Group"}
                                        >
                                            {isCollapsed ? <Plus size={14} strokeWidth={3} /> : <Minus size={14} strokeWidth={3} />}
                                        </button>
                                    )}
                                </div>

                                {/* Floating Labels */}
                                <div className="absolute top-[105%] flex flex-col items-center justify-center pointer-events-none w-max min-w-[200px]">
                                    <span className={`font-black drop-shadow-sm transition-colors ${!isOrgNode && !isGlobal ? 'text-sm' : 'text-lg mt-1'} ${isDark ? 'text-white' : 'text-slate-900'}`}>
                                        {isOrgNode || isGlobal ? node.name : `${node.first_name} ${node.last_name}`}
                                    </span>
                                    {!isOrgNode && !isGlobal && (
                                        <span className={`font-bold drop-shadow-sm text-[11px] text-indigo-600 dark:text-indigo-400`}>
                                            {node.designation}
                                        </span>
                                    )}
                                    
                                    {/* Location Tag for Employees */}
                                    {!isOrgNode && !isGlobal && (
                                        <div className={`mt-1.5 flex items-center px-2.5 py-1 rounded-full border shadow-sm ${isDark ? 'bg-slate-900/90 border-slate-700' : 'bg-white/95 border-slate-200'}`}>
                                            <MapPin size={10} className={isDark ? 'text-slate-400 mr-1.5' : 'text-slate-500 mr-1.5'} />
                                            <span className={`text-[9px] font-bold tracking-wider uppercase ${isDark ? 'text-slate-300' : 'text-slate-600'}`}>
                                                {node.branch_name || 'System'} • {node.building_name || 'Cloud'}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Slide-out Detail Panel (Responsive Mobile Bottom-Sheet) */}
            <AnimatePresence>
                {selectedNode && (
                    <motion.div 
                        variants={panelVariants}
                        initial="hidden" animate="visible" exit="hidden" 
                        transition={{ type: 'spring', damping: 25, stiffness: 200 }} 
                        className="absolute bottom-0 w-full h-[55vh] sm:h-full sm:top-0 sm:right-0 sm:w-[420px] bg-white/95 dark:bg-[#0B121E]/95 backdrop-blur-md shadow-[0_-10px_40px_rgba(0,0,0,0.2)] sm:shadow-2xl border-t sm:border-t-0 sm:border-l border-slate-200 dark:border-slate-800 z-50 flex flex-col rounded-t-[1.5rem] sm:rounded-none overflow-hidden"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-slate-100 dark:border-slate-800/80 bg-slate-50/50 dark:bg-slate-900/30">
                            <h2 className="text-sm font-bold uppercase tracking-widest text-slate-500 dark:text-slate-400">
                                    {selectedNode.type === 'global_node' ? 'Platform Command' : selectedNode.type === 'organization' ? 'Organization Details' : 'Personnel Telemetry'}
                                </h2>
                                <button onClick={() => setSelectedNode(null)} className="p-2 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 transition-colors text-slate-500"><X size={20} /></button>
                            </div>

                            <div className="flex-1 overflow-y-auto p-5 sm:p-8 space-y-6 sm:space-y-8 scrollbar-hide">
                                
                                <div className="flex flex-col items-center text-center">
                                    <div className={`w-20 h-20 sm:w-28 sm:h-28 rounded-full mb-3 sm:mb-5 flex items-center justify-center text-white font-black text-3xl sm:text-4xl shadow-xl border-4 border-white dark:border-slate-900 
                                        ${selectedNode.type === 'global_node' ? 'bg-slate-900 border-indigo-500' : 
                                          selectedNode.type === 'organization' ? 'bg-indigo-600' : 
                                          `bg-gradient-to-br ${getProfileColor(selectedNode.first_name, selectedNode.last_name)}`}`}>
                                        {selectedNode.type === 'global_node' ? <Network className="w-10 h-10 sm:w-12 sm:h-12 text-indigo-400" /> : 
                                         selectedNode.type === 'organization' ? <Building2 className="w-10 h-10 sm:w-12 sm:h-12" /> : 
                                         `${selectedNode.first_name.charAt(0)}${selectedNode.last_name.charAt(0)}`}
                                    </div>
                                    <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white mb-1">
                                        {selectedNode.type === 'organization' || selectedNode.type === 'global_node' ? selectedNode.name : `${selectedNode.first_name} ${selectedNode.last_name}`}
                                    </h2>
                                    <p className="text-sm sm:text-[15px] font-bold text-indigo-500 dark:text-indigo-400 mb-4">
                                        {selectedNode.type === 'global_node' ? 'Smart BMS Central Hub' : selectedNode.type === 'organization' ? 'Partner Organization' : selectedNode.designation}
                                    </p>
                                    
                                    {/* Location Assignment Card */}
                                    {selectedNode.type === 'employee' && (
                                        <div className="w-full bg-slate-50 dark:bg-slate-800/50 border border-slate-100 dark:border-slate-700/50 rounded-xl sm:rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center space-y-2">
                                            <div className="flex items-center gap-2 text-xs font-bold text-slate-700 dark:text-slate-300">
                                                <Building2 size={14} className="text-indigo-500 hidden sm:block"/><Building2 size={12} className="text-indigo-500 sm:hidden"/> 
                                                {selectedNode.organization_name} &bull; {selectedNode.branch_name}
                                            </div>
                                            <div className="flex items-center gap-2 text-xs font-semibold text-slate-500 dark:text-slate-400">
                                                <Layers size={14} className="hidden sm:block" /><Layers size={12} className="sm:hidden" />
                                                {selectedNode.building_name} ({selectedNode.floor_name || 'Admin Level'})
                                            </div>
                                        </div>
                                    )}

                                    {/* Primary Action: Message Link */}
                                    {selectedNode.type === 'employee' && (
                                        <button 
                                            onClick={(e) => { e.stopPropagation(); onMessageUser && onMessageUser(selectedNode); }}
                                            className="mt-4 sm:mt-5 w-full flex items-center justify-center gap-2.5 px-6 py-2.5 sm:py-3.5 bg-blue-600 hover:bg-blue-700 text-white rounded-[1rem] shadow-lg shadow-blue-600/20 font-bold transition-all active:scale-[0.98]"
                                        >
                                            <MessageSquare size={18} className="fill-blue-600 text-white" />
                                            Message {selectedNode.first_name}
                                        </button>
                                    )}
                                </div>

                                {selectedNode.type === 'employee' ? (
                                    <>
                                        <div>
                                            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 ml-1">Contact Routing</h3>
                                            <div className="bg-slate-50 dark:bg-slate-800/40 rounded-[1.25rem] p-4 border border-slate-100 dark:border-slate-700/50 space-y-4 shadow-sm">
                                                <div className="flex items-center gap-3.5 text-sm text-slate-700 dark:text-slate-200 font-medium">
                                                    <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 text-indigo-500"><Mail size={16} /></div>
                                                    <span className="truncate">{selectedNode.email}</span>
                                                </div>
                                                <div className="flex items-center gap-3.5 text-sm text-slate-700 dark:text-slate-200 font-medium">
                                                    <div className="p-2 rounded-lg bg-indigo-100 dark:bg-indigo-500/20 text-indigo-500"><Phone size={16} /></div>
                                                    {selectedNode.phone || 'N/A'}
                                                </div>
                                            </div>
                                        </div>

                                        <div>
                                            <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-400 mb-3 ml-1">Allocated Hardware</h3>
                                            {activeAssets.length > 0 ? (
                                                <div className="space-y-3">
                                                    {activeAssets.map(asset => {
                                                        const AssetIcon = getAssetIcon(asset.asset_type);
                                                        return (
                                                            <div key={asset.asset_id} className="bg-slate-50 dark:bg-slate-800/40 rounded-[1.25rem] p-3.5 border border-slate-100 dark:border-slate-700/50 flex items-center justify-between shadow-sm">
                                                                <div className="flex items-center gap-3 text-sm">
                                                                    <div className="p-2 rounded-lg bg-white dark:bg-slate-700 shadow-sm text-slate-600 dark:text-slate-300"><AssetIcon size={16} /></div>
                                                                    <span className="font-bold text-slate-800 dark:text-slate-100">{asset.asset_name}</span>
                                                                </div>
                                                                <span className="text-[10px] px-2.5 py-1 bg-indigo-100 dark:bg-indigo-500/20 text-indigo-700 dark:text-indigo-300 rounded-lg font-bold uppercase tracking-wide">{asset.asset_type}</span>
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            ) : (
                                                <div className="flex flex-col items-center justify-center p-6 bg-slate-50 dark:bg-slate-800/20 border border-dashed border-slate-200 dark:border-slate-700 rounded-[1.25rem]">
                                                    <MonitorSmartphone className="text-slate-300 dark:text-slate-600 mb-2" size={24} />
                                                    <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">No active assets assigned.</p>
                                                </div>
                                            )}
                                        </div>

                                        {canViewPayroll && activePayroll && (
                                            <div className="pt-2">
                                                <div className="flex items-center justify-between mb-3 ml-1">
                                                    <h3 className="text-[10px] font-bold uppercase tracking-widest text-emerald-500 flex items-center gap-1.5"><ShieldCheck size={14} /> Level 1 Clearance: Payroll</h3>
                                                </div>
                                                <div className="bg-emerald-50 dark:bg-emerald-500/5 rounded-[1.25rem] p-5 border border-emerald-200 dark:border-emerald-500/20 space-y-4 shadow-sm relative overflow-hidden">
                                                    <div className="absolute -right-6 -top-6 text-emerald-500/10 rotate-12"><ShieldCheck size={100} /></div>
                                                    <div className="relative z-10 flex justify-between items-center text-sm font-semibold"><span className="text-slate-600 dark:text-slate-400">Basic Component</span><span className="text-slate-900 dark:text-white">₹{formatCurrency(activePayroll.basic_salary)}</span></div>
                                                    <div className="relative z-10 flex justify-between items-center text-sm font-semibold"><span className="text-slate-600 dark:text-slate-400">Bonus & Allowance</span><span className="text-slate-900 dark:text-white">+ ₹{formatCurrency(activePayroll.bonus)}</span></div>
                                                    <div className="relative z-10 flex justify-between items-center text-sm font-semibold"><span className="text-slate-600 dark:text-slate-400">Deductions & Tax</span><span className="text-rose-500">- ₹{formatCurrency(activePayroll.deductions)}</span></div>
                                                    <div className="relative z-10 pt-4 mt-4 border-t border-emerald-200/60 dark:border-emerald-500/20 flex justify-between items-center"><span className="font-black text-emerald-800 dark:text-emerald-400 uppercase tracking-widest text-xs">Net Month End</span><span className="text-xl font-black text-emerald-600 dark:text-emerald-400">₹{formatCurrency(activePayroll.net_salary)}</span></div>
                                                </div>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <>
                                        <div className="grid grid-cols-2 gap-4 mt-2">
                                            <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50 flex flex-col items-center justify-center shadow-sm">
                                                <Users size={24} className="text-indigo-500 mb-2" />
                                                <span className="text-2xl font-black text-slate-900 dark:text-white">{aggregatedStats?.totalEmps || 0}</span>
                                                <span className="text-[10px] uppercase font-bold text-slate-500 mt-1">Total Org Size</span>
                                            </div>
                                            <div className="bg-slate-50 dark:bg-slate-800/40 rounded-2xl p-4 border border-slate-100 dark:border-slate-700/50 flex flex-col items-center justify-center shadow-sm">
                                                <Server size={24} className="text-teal-500 mb-2" />
                                                <span className="text-2xl font-black text-slate-900 dark:text-white">{aggregatedStats?.totalAssets || 0}</span>
                                                <span className="text-[10px] uppercase font-bold text-slate-500 mt-1">Managed Assets</span>
                                            </div>
                                        </div>
                                        {canViewPayroll && aggregatedStats && (
                                            <div className="mt-6 p-5 bg-emerald-50 dark:bg-emerald-900/20 rounded-2xl border border-emerald-200 dark:border-emerald-800 shadow-sm">
                                                <h3 className="text-[10px] font-bold uppercase tracking-widest text-emerald-600 dark:text-emerald-400 mb-1 flex items-center gap-1.5"><ShieldCheck size={14} /> Total Burn Rate</h3>
                                                <p className="text-xs font-semibold text-emerald-800/70 dark:text-emerald-500/70 mb-4">Total localized payroll expenditure globally.</p>
                                                <span className="text-3xl font-black text-emerald-700 dark:text-emerald-400">₹{formatCurrency(aggregatedStats.totalPayroll)}</span>
                                            </div>
                                        )}
                                    </>
                                )}
                            </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
}