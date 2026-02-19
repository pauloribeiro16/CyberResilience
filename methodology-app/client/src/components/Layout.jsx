import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Home, FileText, CheckCircle, RotateCw, Activity, ChevronDown, Plus, Folder, Lock, BookOpen, Save, ClipboardList, Pencil } from 'lucide-react';
import axios from 'axios';

const Layout = ({ children }) => {
    const location = useLocation();
    const [projects, setProjects] = useState([]);
    const [activeProjectData, setActiveProjectData] = useState(null);
    const [isMenuOpen, setIsMenuOpen] = useState(false);
    const [newProjectName, setNewProjectName] = useState("");
    const [showNewInput, setShowNewInput] = useState(false);
    const [isRenaming, setIsRenaming] = useState(false);
    const [renameValue, setRenameValue] = useState("");

    const fetchProjects = () => {
        axios.get('/api/projects')
            .then(res => {
                if (res.data && res.data.success && Array.isArray(res.data.projects)) {
                    const { projects, activeProjectId } = res.data;
                    const projectsWithActive = projects.map(p => ({
                        ...p,
                        isActive: p.id === activeProjectId
                    }));
                    setProjects(projectsWithActive);
                } else {
                    console.warn("Invalid projects response:", res.data);
                    setProjects([]);
                }
            })
            .catch(err => {
                console.error(err);
                setProjects([]);
            });
    };

    const fetchActiveData = () => {
        axios.get('/api/case-data')
            .then(res => {
                if (res.data && res.data.success) setActiveProjectData(res.data.data);
            })
            .catch(err => console.error(err));
    };

    useEffect(() => {
        fetchProjects();
        fetchActiveData();
    }, [location.pathname]); // Re-fetch on navigation

    const activeProject = (Array.isArray(projects) ? projects.find(p => p.isActive) : null) || { name: "Select Project" };

    const switchProject = async (id) => {
        try {
            await axios.post('/api/projects/switch', { projectId: id });
            fetchProjects();
            fetchActiveData();
            setIsMenuOpen(false);
            window.location.reload();
        } catch (err) {
            console.error(err);
        }
    };

    const createProject = async () => {
        if (!newProjectName.trim()) return;
        try {
            await axios.post('/api/projects', { name: newProjectName });
            setNewProjectName("");
            setShowNewInput(false);
            fetchProjects();
            fetchActiveData();
            setIsMenuOpen(false);
            window.location.reload();
        } catch (err) {
            console.error(err);
        }
    };

    const handleRename = async () => {
        if (!renameValue.trim()) return;
        try {
            await axios.put('/api/projects/rename', { name: renameValue });
            setIsRenaming(false);
            fetchProjects();
            fetchActiveData();
        } catch (err) {
            console.error('Error renaming project:', err);
        }
    };

    const handleSaveProject = async () => {
        try {
            const res = await axios.get('/api/case-data');
            if (res.data.success) {
                const projectData = res.data.data;
                const dataStr = JSON.stringify(projectData, null, 2);
                const dataBlob = new Blob([dataStr], { type: 'application/json' });
                const url = URL.createObjectURL(dataBlob);
                const link = document.createElement('a');
                link.href = url;
                link.download = `${projectData.name || 'project'}_${new Date().toISOString().split('T')[0]}.json`;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
                URL.revokeObjectURL(url);
            }
        } catch (err) {
            console.error('Error saving project:', err);
            alert('Failed to save project. Please try again.');
        }
    };

    // Define locking logic
    const progress = activeProjectData?.progress || { phase1: false, phase2: false };

    const navItems = [
        { path: '/', label: 'Overview', icon: Home, locked: false },
        { path: '/regulations', label: 'Regulations', icon: BookOpen, locked: false }, // NEW
        { path: '/phase1', label: '1. Context', icon: FileText, locked: false }, // Always open
        { path: '/phase2', label: '2. Goals', icon: CheckCircle, locked: !progress.phase1 },
        { path: '/phase3', label: '3. Risk Process', icon: RotateCw, locked: !progress.phase2 }, // Needs Phase 2 done
        { path: '/reports', label: 'Reports', icon: ClipboardList, locked: false },
    ];

    return (
        <div className="flex h-screen bg-gray-50">
            {/* Sidebar */}
            <aside className="w-64 bg-white border-r border-gray-200 shadow-sm flex flex-col">
                <div className="p-6 border-b border-gray-100">
                    <div className="flex items-center space-x-2 mb-4 text-indigo-700">
                        <Activity className="h-6 w-6" />
                        <span className="text-xl font-bold">CyberResilience</span>
                    </div>

                    {/* Project Switcher */}
                    <div className="relative">
                        {isRenaming ? (
                            <div className="w-full px-3 py-2 bg-gray-50 rounded-lg border border-indigo-300">
                                <div className="flex items-center mb-2">
                                    <Folder className="h-4 w-4 mr-2 text-indigo-500" />
                                    <input
                                        type="text"
                                        autoFocus
                                        value={renameValue}
                                        onChange={(e) => setRenameValue(e.target.value)}
                                        onKeyDown={(e) => {
                                            if (e.key === 'Enter') handleRename();
                                            if (e.key === 'Escape') setIsRenaming(false);
                                        }}
                                        className="w-full text-sm font-medium border border-gray-300 rounded px-2 py-1 focus:outline-none focus:ring-1 focus:ring-indigo-500"
                                    />
                                </div>
                                <div className="flex justify-end space-x-2">
                                    <button
                                        onClick={() => setIsRenaming(false)}
                                        className="px-2 py-1 text-xs text-gray-500 hover:text-gray-700 border border-gray-200 rounded hover:bg-gray-100 transition-colors"
                                    >
                                        Cancel
                                    </button>
                                    <button
                                        onClick={handleRename}
                                        className="px-3 py-1 text-xs text-white bg-indigo-600 rounded hover:bg-indigo-700 transition-colors font-medium"
                                    >
                                        Save
                                    </button>
                                </div>
                            </div>
                        ) : (
                            <button
                                onClick={() => setIsMenuOpen(!isMenuOpen)}
                                className="w-full flex items-center justify-between px-3 py-2 text-sm font-medium text-gray-700 bg-gray-50 rounded-lg border border-gray-200 hover:bg-gray-100 transition-colors"
                            >
                                <span className="flex items-center truncate">
                                    <Folder className="h-4 w-4 mr-2 text-gray-500" />
                                    {activeProject.name}
                                </span>
                                <div className="flex items-center space-x-1">
                                    <span
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setRenameValue(activeProject.name);
                                            setIsRenaming(true);
                                        }}
                                        className="p-0.5 text-gray-400 hover:text-indigo-600 transition-colors rounded"
                                        title="Rename project"
                                    >
                                        <Pencil className="h-3 w-3" />
                                    </span>
                                    <ChevronDown className="h-4 w-4 text-gray-400" />
                                </div>
                            </button>
                        )}

                        {isMenuOpen && (
                            <div className="absolute top-full left-0 w-full mt-1 bg-white border border-gray-200 rounded-lg shadow-lg z-20 overflow-hidden">
                                <div className="max-h-48 overflow-y-auto">
                                    {projects.map(p => (
                                        <button
                                            key={p.id}
                                            onClick={() => switchProject(p.id)}
                                            className={`w-full text-left px-4 py-2 text-sm hover:bg-indigo-50 flex items-center ${p.isActive ? 'text-indigo-600 font-medium bg-indigo-50' : 'text-gray-600'}`}
                                        >
                                            {p.name}
                                            {p.isActive && <CheckCircle className="h-3 w-3 ml-auto" />}
                                        </button>
                                    ))}
                                </div>
                                <div className="border-t border-gray-100 p-2 bg-gray-50">
                                    {showNewInput ? (
                                        <div className="flex flex-col space-y-2">
                                            <input
                                                type="text"
                                                autoFocus
                                                placeholder="Project Name"
                                                className="w-full text-xs p-1 border rounded"
                                                value={newProjectName}
                                                onChange={(e) => setNewProjectName(e.target.value)}
                                            />
                                            <button
                                                onClick={createProject}
                                                className="w-full bg-indigo-600 text-white text-xs py-1 rounded hover:bg-indigo-700"
                                            >
                                                Create
                                            </button>
                                        </div>
                                    ) : (
                                        <button
                                            onClick={() => setShowNewInput(true)}
                                            className="w-full flex items-center justify-center space-x-1 text-xs text-indigo-600 font-medium hover:text-indigo-800 py-1"
                                        >
                                            <Plus className="h-3 w-3" /> <span>New Project</span>
                                        </button>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <nav className="flex-1 p-4 space-y-1">
                    {navItems.map((item) => {
                        const isActive = location.pathname === item.path;
                        const Icon = item.icon;

                        if (item.locked) {
                            return (
                                <div key={item.path} className="flex items-center space-x-3 px-4 py-3 rounded-lg text-gray-300 cursor-not-allowed">
                                    <Lock className="h-4 w-4" />
                                    <span>{item.label}</span>
                                </div>
                            );
                        }

                        return (
                            <Link
                                key={item.path}
                                to={item.path}
                                className={`flex items-center space-x-3 px-4 py-3 rounded-lg transition-colors ${isActive
                                    ? 'bg-indigo-50 text-indigo-700 font-medium'
                                    : 'text-gray-600 hover:bg-gray-100'
                                    }`}
                            >
                                <Icon className={`h-5 w-5 ${isActive ? 'text-indigo-600' : 'text-gray-400'}`} />
                                <span>{item.label}</span>
                            </Link>
                        );
                    })}
                </nav>
                <div className="p-4 border-t border-gray-100">
                    <p className="text-xs text-center text-gray-400">
                        {progress.phase1 ? "Phase 1 Done" : "Phase 1 Pending"} • {progress.phase2 ? "Phase 2 Done" : "Phase 2 Pending"}
                    </p>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 overflow-y-auto">
                {/* Top Bar with Save Button */}
                <div className="bg-white border-b border-gray-200 px-8 py-4 flex items-center justify-between shadow-sm sticky top-0 z-10 pr-80">
                    <div className="text-sm text-gray-500">
                        {navItems.find(item => item.path === location.pathname)?.label || 'RiskMethod'}
                    </div>
                    <button
                        onClick={handleSaveProject}
                        className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700  transition-colors shadow-sm text-sm font-medium"
                        title="Download project data as JSON"
                    >
                        <Save className="h-4 w-4" />
                        <span>Save Project</span>
                    </button>
                </div>

                {/* Page Content */}
                <div className="p-8">
                    {children}
                </div>
            </main>
        </div>
    );
};

export default Layout;
