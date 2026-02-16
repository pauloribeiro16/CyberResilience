import { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, Shield, FileText, Check, Lock, ChevronRight, Eye, Edit2, Save, X } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import TraceabilityPanel from '../components/TraceabilityPanel';

const Phase2 = () => {
    const navigate = useNavigate();
    const [caseData, setCaseData] = useState(null);
    const [isPanelMinimized, setIsPanelMinimized] = useState(false);
    const [activeTab, setActiveTab] = useState('privacy'); // privacy, security, rules

    // Edit Mode State
    const [isEditing, setIsEditing] = useState(false);
    const [editContent, setEditContent] = useState("");

    // Upload states
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        fetchData();
    }, []);

    // When tab changes, reset edit mode
    useEffect(() => {
        setIsEditing(false);
    }, [activeTab]);

    const fetchData = () => {
        axios.get('http://localhost:3001/api/case-data')
            .then(res => {
                if (res.data.success) setCaseData(res.data.data);
            })
            .catch(err => console.error(err));
    };

    const handleUpload = async (e, type) => {
        const file = e.target.files[0];
        if (!file) return;

        const formData = new FormData();
        formData.append('type', type);
        formData.append('file', file);

        setUploading(true);
        setError(null);

        try {
            await axios.post('http://localhost:3001/api/save-goals', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            fetchData();
        } catch (err) {
            console.error(err);
            setError("Upload failed.");
        } finally {
            setUploading(false);
        }
    };

    const enableEdit = () => {
        setEditContent(caseData.goals[activeTab]);
        setIsEditing(true);
    };

    const saveEdit = async () => {
        try {
            await axios.post('http://localhost:3001/api/update-goal', {
                type: activeTab,
                content: editContent
            });
            // Update local state optimized
            setCaseData(prev => ({
                ...prev,
                goals: { ...prev.goals, [activeTab]: editContent }
            }));
            setIsEditing(false);
            // Re-fetch to ensure parsed rules are updated if necessary
            if (activeTab === 'rules') fetchData();
        } catch (err) {
            console.error(err);
        }
    };

    if (!caseData) return <div>Loading...</div>;

    const tabs = [
        { id: 'privacy', label: 'Privacy Goals', icon: Lock, description: "Define Privacy Goals based on GDPR/Context." },
        { id: 'security', label: 'Security Goals', icon: Shield, description: "Define Security Goals (Confidentiality, Integrity, Availability)." },
        { id: 'rules', label: 'Rules Catalog', icon: FileText, description: "Establish the initial architectural rules catalog." },
    ];

    const currentGoalContent = caseData.goals[activeTab];

    return (
        <div className="flex bg-gray-50 min-h-screen">
            {/* Main Content Area - Responsive padding based on panel state */}
            <div className={`flex-1 transition-all duration-300 ${isPanelMinimized ? 'pr-16' : 'pr-80'}`}>
                <div className="mb-6">
                    <h2 className="text-2xl font-bold text-gray-900">Phase 2: Goal Definition</h2>
                    <p className="text-gray-500 mt-1">Translate context into specific Privacy & Security goals.</p>
                </div>

                {/* Tabs */}
                <div className="flex space-x-4 border-b border-gray-200 mb-6">
                    {tabs.map(tab => {
                        const Icon = tab.icon;
                        const isDone = caseData.goals[tab.id] && caseData.goals[tab.id].length > 0;
                        return (
                            <button
                                key={tab.id}
                                onClick={() => setActiveTab(tab.id)}
                                className={`flex items-center px-4 py-3 border-b-2 font-medium text-sm transition-colors ${activeTab === tab.id
                                    ? 'border-indigo-600 text-indigo-600 bg-indigo-50/50'
                                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                                    }`}
                            >
                                <Icon className={`h-4 w-4 mr-2 ${isDone ? 'text-green-500' : ''}`} />
                                {tab.label}
                                {isDone && <Check className="h-3 w-3 ml-2 text-green-500" />}
                            </button>
                        );
                    })}
                </div>

                {/* Content Panel */}
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 min-h-[500px]">
                    <div className="flex justify-between items-start mb-8">
                        <div>
                            <h3 className="text-xl font-bold text-gray-900 mb-2 flex items-center">
                                {tabs.find(t => t.id === activeTab).label}
                            </h3>
                            <p className="text-gray-500">{tabs.find(t => t.id === activeTab).description}</p>
                        </div>
                        {currentGoalContent && !isEditing && (
                            <button
                                onClick={enableEdit}
                                className="flex items-center text-sm font-medium text-indigo-600 hover:bg-indigo-50 px-3 py-2 rounded-lg transition-colors border border-indigo-200"
                            >
                                <Edit2 className="h-4 w-4 mr-2" /> Edit Content
                            </button>
                        )}
                        {isEditing && (
                            <div className="flex space-x-2">
                                <button
                                    onClick={() => setIsEditing(false)}
                                    className="flex items-center text-sm font-medium text-gray-500 hover:bg-gray-100 px-3 py-2 rounded-lg transition-colors"
                                >
                                    <X className="h-4 w-4 mr-2" /> Cancel
                                </button>
                                <button
                                    onClick={saveEdit}
                                    className="flex items-center text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 px-3 py-2 rounded-lg transition-colors shadow-sm"
                                >
                                    <Save className="h-4 w-4 mr-2" /> Save Changes
                                </button>
                            </div>
                        )}
                    </div>

                    {isEditing ? (
                        <div className="h-[500px]">
                            <textarea
                                value={editContent}
                                onChange={(e) => setEditContent(e.target.value)}
                                className="w-full h-full p-4 border border-gray-300 rounded-lg font-mono text-sm focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500"
                            />
                        </div>
                    ) : (
                        currentGoalContent ? (
                            <div className="space-y-6">
                                <div className="prose max-w-none bg-gray-50 p-6 rounded-lg border border-gray-100">
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{currentGoalContent}</ReactMarkdown>
                                </div>
                                <div className="flex justify-end">
                                    <label className="cursor-pointer flex items-center px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50">
                                        <Upload className="h-4 w-4 mr-2" /> Replace File
                                        <input
                                            type="file"
                                            className="hidden"
                                            accept=".md"
                                            onChange={(e) => handleUpload(e, activeTab)}
                                        />
                                    </label>
                                </div>
                            </div>
                        ) : (
                            <div className="flex flex-col items-center justify-center h-64 border-2 border-dashed border-gray-200 rounded-lg bg-gray-50">
                                <div className="h-12 w-12 bg-indigo-50 rounded-full flex items-center justify-center mb-4 text-indigo-600">
                                    <Upload className="h-6 w-6" />
                                </div>
                                <p className="text-gray-900 font-medium mb-1">Upload {tabs.find(t => t.id === activeTab).label}</p>
                                <p className="text-gray-500 text-sm mb-4">Upload a markdown file (.md) or start writing directly</p>
                                <div className="flex space-x-3">
                                    <label className="cursor-pointer">
                                        <span className="px-4 py-2 bg-white border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors shadow-sm text-sm font-medium">
                                            Select File
                                        </span>
                                        <input
                                            type="file"
                                            className="hidden"
                                            accept=".md"
                                            onChange={(e) => handleUpload(e, activeTab)}
                                        />
                                    </label>
                                    <button
                                        onClick={enableEdit}
                                        className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm text-sm font-medium flex items-center"
                                    >
                                        <Edit2 className="h-4 w-4 mr-2" /> Start Writing
                                    </button>
                                </div>
                                {uploading && <p className="mt-4 text-sm text-indigo-600">Uploading...</p>}
                            </div>
                        )
                    )}
                </div>

                <div className="flex justify-end mt-8">
                    <button
                        onClick={() => navigate('/phase3')}
                        disabled={!caseData.progress.phase2}
                        className={`flex items-center px-6 py-3 rounded-lg text-white font-medium transition-colors shadow-sm ${caseData.progress.phase2
                            ? 'bg-green-600 hover:bg-green-700'
                            : 'bg-gray-300 cursor-not-allowed'
                            }`}
                    >
                        <Check className="mr-2 h-4 w-4" /> Confirm & Proceed to Phase 3
                    </button>
                </div>
            </div>

            {/* Traceability Panel */}
            <TraceabilityPanel
                context={caseData.context}
                compliance={caseData.compliance}
                goals={caseData.goals} // Pass goals mainly so potential future logic knows state, though Phase 2 is about CREATING goals
                rulesCatalog={caseData.goals?.rules} // Pass rules markdown for counting in panel
                isMinimized={isPanelMinimized}
                setIsMinimized={setIsPanelMinimized}
            />
        </div>
    );
};

export default Phase2;
