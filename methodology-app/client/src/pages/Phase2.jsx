import { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, Shield, FileText, Check, Lock, Edit2, Save, X, Plus, Trash2, ChevronRight, AlertCircle, AlertTriangle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import TraceabilityPanel from '../components/TraceabilityPanel';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const Phase2 = () => {
    const navigate = useNavigate();
    const [caseData, setCaseData] = useState(null);
    const [isPanelMinimized, setIsPanelMinimized] = useState(false);
    const [activeTab, setActiveTab] = useState('privacy'); // privacy, security, complianceRules, bestPracticeRules

    // Edit State
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({});
    const [isAdding, setIsAdding] = useState(false);

    // Delete Modal State
    const [deleteModalOpen, setDeleteModalOpen] = useState(false);
    const [itemToDelete, setItemToDelete] = useState(null);

    // Upload states
    const [uploading, setUploading] = useState(false);
    const [error, setError] = useState(null);
    const [showDeleteAllModal, setShowDeleteAllModal] = useState(false);

    useEffect(() => {
        fetchData();
    }, []);

    // When tab changes, reset edit/delete modes/errors
    useEffect(() => {
        setEditingId(null);
        setIsAdding(false);
        setError(null);
        setDeleteModalOpen(false);
        setItemToDelete(null);
    }, [activeTab]);

    const fetchData = () => {
        axios.get('/api/case-data')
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
            await axios.post('/api/save-goals', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            fetchData();
        } catch (err) {
            console.error(err);
            // Display backend error message if available
            const msg = err.response?.data || "Upload failed. Make sure server is running.";
            setError(msg);
        } finally {
            setUploading(false);
            // Reset file input
            e.target.value = null;
        }
    };

    const startEdit = (item) => {
        setEditingId(item.id);
        setEditForm({ ...item });
        setIsAdding(false);
        setError(null);
    };

    const cancelEdit = () => {
        setEditingId(null);
        setEditForm({});
        setIsAdding(false);
        setError(null);
    };

    const saveItem = async (index) => {
        try {
            if (isAdding) {
                await axios.post('/api/add-goal-item', {
                    type: activeTab,
                    item: editForm
                });
            } else {
                await axios.post('/api/update-goal-item', {
                    type: activeTab,
                    index: index,
                    item: editForm
                });
            }
            fetchData();
            cancelEdit();
        } catch (err) {
            console.error("Failed to save", err);
            setError("Failed to save item. " + (err.response?.data || ""));
        }
    };

    // Trigger Custom Modal
    const confirmDelete = (index) => {
        setItemToDelete(index);
        setDeleteModalOpen(true);
        setError(null);
    };

    const executeDelete = async () => {
        if (itemToDelete === null) return;

        try {
            await axios.post('/api/delete-goal-item', {
                type: activeTab,
                index: itemToDelete
            });
            fetchData();
            setDeleteModalOpen(false);
            setItemToDelete(null);
        } catch (err) {
            console.error("Failed to delete", err);
            setError("Failed to delete item. " + (err.response?.data || ""));
            setDeleteModalOpen(false);
        }
    };

    const startAdd = () => {
        setIsAdding(true);
        setEditingId('NEW');
        setError(null);
        if (activeTab === 'complianceRules' || activeTab === 'bestPracticeRules') {
            setEditForm({ id: '', title: '', statement: '', type: 'Technology', category: '', traceability: '' });
        } else {
            setEditForm({ id: '', goal: '', description: '', metric: '' });
        }
    };

    const handleDeleteAllGoals = async () => {
        const typeName = activeTab === 'privacy' ? 'Privacy Goals' :
            activeTab === 'security' ? 'Security Goals' :
                activeTab === 'complianceRules' ? 'Compliance Rules' : 'Best Practice Rules';

        try {
            await axios.post('/api/delete-goals', { type: activeTab });
            fetchData();
            setShowDeleteAllModal(false); // Close modal on success
        } catch (err) {
            console.error(err);
            setError('Failed to delete ' + typeName);
            setShowDeleteAllModal(false); // Close modal even on error
        }
    };


    if (!caseData) return <div className="p-10 text-center">Loading...</div>;

    const tabs = [
        { id: 'privacy', label: 'Privacy Goals', icon: Lock, description: "Define Privacy Goals based on GDPR/Context." },
        { id: 'security', label: 'Security Goals', icon: Shield, description: "Define Security Goals (Confidentiality, Integrity, Availability)." },
        { id: 'complianceRules', label: 'Compliance Rules', icon: FileText, description: "Mandatory regulations (GDPR, CRA, PCI-DSS)." },
        { id: 'bestPracticeRules', label: 'Best Practice Rules', icon: FileText, description: "Industry standards (NIST, OWASP, ISO 27001)." },
    ];

    // Helper to check if a tab has data
    const hasData = (tabId) => {
        const data = caseData.goals[tabId];
        return Array.isArray(data) && data.length > 0;
    };

    const currentItems = caseData.goals[activeTab] || [];

    return (
        <div className="flex bg-gray-50 min-h-screen relative">
            {/* Custom Delete Modal */}
            {deleteModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-black bg-opacity-50 backdrop-blur-sm p-4">
                    <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 animate-in fade-in zoom-in duration-200">
                        <div className="flex items-center space-x-3 text-red-600 mb-4">
                            <div className="bg-red-100 p-2 rounded-full">
                                <AlertTriangle className="h-6 w-6" />
                            </div>
                            <h3 className="text-lg font-bold">Confirm Deletion</h3>
                        </div>
                        <p className="text-gray-600 mb-6">
                            Are you sure you want to delete this item? This action cannot be undone.
                        </p>
                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setDeleteModalOpen(false)}
                                className="px-4 py-2 text-gray-700 bg-gray-100 hover:bg-gray-200 rounded-lg font-medium transition-colors"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={executeDelete}
                                className="px-4 py-2 text-white bg-red-600 hover:bg-red-700 rounded-lg font-medium shadow-md transition-all transform active:scale-95"
                            >
                                Delete Item
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Main Content Area */}
            <div className={`flex-1 transition-all duration-300 ${isPanelMinimized ? 'pr-16' : 'pr-80'}`}>
                {/* Header Section with Gradient */}
                <div className="bg-gradient-to-r from-indigo-900 to-indigo-700 text-white p-8 pb-12 shadow-md">
                    <h2 className="text-3xl font-bold mb-2">Phase 2: Goal Definition</h2>
                    <p className="text-indigo-100 opacity-90 max-w-2xl">Translate your context into specific, actionable Privacy & Security goals. Define the rules that will guide your architecture.</p>
                </div>

                {/* Overlapping Content Container */}
                <div className="px-6 -mt-8 pb-20">
                    {/* Tabs */}
                    <div className="flex space-x-2 px-2 mb-0 overflow-x-auto no-scrollbar">
                        {tabs.map(tab => {
                            const Icon = tab.icon;
                            const isDone = hasData(tab.id);
                            return (
                                <button
                                    key={tab.id}
                                    onClick={() => setActiveTab(tab.id)}
                                    className={`flex items-center px-5 py-3 font-medium text-sm transition-all rounded-t-xl border-t border-l border-r shadow-sm ${activeTab === tab.id
                                        ? 'bg-white text-indigo-700 border-gray-100 translate-y-1 z-10'
                                        : 'bg-indigo-800/20 backdrop-blur-sm text-white/80 border-transparent hover:bg-indigo-800/40 hover:text-white'
                                        }`}
                                >
                                    <Icon className={`h-4 w-4 mr-2 ${isDone && activeTab !== tab.id ? 'text-green-400' : ''}`} />
                                    {tab.label}
                                    {isDone && <Check className="h-3 w-3 ml-2 text-green-400" />}
                                </button>
                            );
                        })}
                    </div>

                    <div className="bg-white rounded-xl shadow-lg border border-gray-100 p-6 min-h-[500px]">
                        <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 pb-6 border-b border-gray-100 gap-4">
                            <div>
                                <h3 className="text-xl font-bold text-gray-900 flex items-center">
                                    {tabs.find(t => t.id === activeTab).label}
                                    <span className="ml-3 text-xs bg-gray-100 text-gray-500 py-1 px-2 rounded-full font-normal">
                                        {currentItems.length} items
                                    </span>
                                </h3>
                                <p className="text-sm text-gray-500 mt-1">{tabs.find(t => t.id === activeTab).description}</p>
                            </div>
                            <div className="flex space-x-3 w-full md:w-auto">
                                <label className="cursor-pointer group flex items-center justify-center flex-1 md:flex-none px-4 py-2 bg-white border border-gray-300 rounded-lg shadow-sm text-sm font-medium text-gray-700 hover:bg-gray-50 hover:text-indigo-600 transition-colors">
                                    <Upload className="h-4 w-4 mr-2 group-hover:scale-110 transition-transform" />
                                    <span>Import CSV/MD</span>
                                    <input
                                        type="file"
                                        className="hidden"
                                        accept=".md,.txt"
                                        onChange={(e) => handleUpload(e, activeTab)}
                                    />
                                </label>
                                <button
                                    onClick={startAdd}
                                    disabled={isAdding}
                                    className="flex items-center justify-center flex-1 md:flex-none px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm text-sm font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 active:scale-95"
                                >
                                    <Plus className="h-4 w-4 mr-2" /> Add Item
                                </button>
                            </div>
                            {currentItems.length > 0 && (
                                <button
                                    onClick={() => setShowDeleteAllModal(true)}
                                    className="flex items-center px-4 py-2 text-sm text-red-600 font-medium hover:underline"
                                >
                                    <Trash2 className="h-4 w-4 mr-1" /> Delete All
                                </button>
                            )}
                        </div>

                        {error && (
                            <div className="mb-6 p-4 bg-red-50 border-l-4 border-red-500 rounded-r-lg flex items-start animate-in slide-in-from-top-2">
                                <AlertCircle className="h-5 w-5 text-red-600 mt-0.5 mr-3 flex-shrink-0" />
                                <div>
                                    <h4 className="text-sm font-bold text-red-800">Error</h4>
                                    <p className="text-sm text-red-700 mt-0.5">{error && typeof error === 'object' ? JSON.stringify(error) : error}</p>
                                </div>
                            </div>
                        )}

                        {uploading && (
                            <div className="mb-6 p-4 bg-blue-50 border-l-4 border-blue-500 rounded-r-lg flex items-center animate-pulse">
                                <div className="mr-3 h-4 w-4 border-2 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
                                <span className="text-sm font-medium text-blue-700">Uploading and processing file...</span>
                            </div>
                        )}

                        {currentItems.length === 0 && !isAdding ? (
                            <div className="text-center py-20 border-2 border-dashed border-gray-200 rounded-2xl bg-gray-50 hover:bg-gray-100 transition-colors cursor-pointer group" onClick={startAdd}>
                                <div className="mx-auto h-16 w-16 text-gray-300 group-hover:text-indigo-400 group-hover:scale-110 transition-all mb-4 bg-white rounded-full flex items-center justify-center shadow-sm">
                                    {activeTab === 'privacy' && <Lock className="h-8 w-8" />}
                                    {activeTab === 'security' && <Shield className="h-8 w-8" />}
                                    {(activeTab === 'complianceRules' || activeTab === 'bestPracticeRules') && <FileText className="h-8 w-8" />}
                                </div>
                                <h3 className="text-lg font-bold text-gray-900">No items yet</h3>
                                <p className="text-gray-500 mt-1 mb-6 max-w-xs mx-auto">Get started by adding your first goal manually or importing from a file.</p>
                                <button onClick={(e) => { e.stopPropagation(); startAdd(); }} className="px-5 py-2.5 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 font-medium text-sm shadow-md">
                                    Create First Item
                                </button>
                            </div>
                        ) : (
                            <div className="space-y-4">
                                {isAdding && (
                                    <div className="border border-indigo-200 rounded-xl p-5 bg-indigo-50/50 mb-6 shadow-inner animate-in slide-in-from-top-4">
                                        <div className="flex justify-between items-center mb-4">
                                            <h4 className="text-sm font-bold text-indigo-800 uppercase tracking-wide flex items-center">
                                                <div className="p-1 items-center justify-center bg-indigo-200 rounded mr-2"><Plus className="h-3 w-3 text-indigo-700" /></div>
                                                New Item
                                            </h4>
                                            <button onClick={cancelEdit} className="text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>
                                        </div>

                                        <div className="grid gap-5">
                                            {(activeTab === 'complianceRules' || activeTab === 'bestPracticeRules') ? (
                                                <>
                                                    <div className="grid grid-cols-12 gap-4">
                                                        <div className="col-span-3 sm:col-span-2"><label className="block text-xs font-bold text-indigo-700 mb-1">ID</label><input value={editForm.id} onChange={e => setEditForm({ ...editForm, id: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" placeholder="RULE-01" autoFocus /></div>
                                                        <div className="col-span-9 sm:col-span-10"><label className="block text-xs font-bold text-indigo-700 mb-1">Title</label><input value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" placeholder="E.g., User-Initiated Deletion Logic" /></div>
                                                    </div>
                                                    <div><label className="block text-xs font-bold text-indigo-700 mb-1">Statement / Description</label><textarea value={editForm.statement} onChange={e => setEditForm({ ...editForm, statement: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" rows={2} placeholder="The detailed rule description..." /></div>
                                                    <div className="grid grid-cols-3 gap-4">
                                                        <div><label className="block text-xs font-bold text-indigo-700 mb-1">Type</label>
                                                            <select value={editForm.type} onChange={e => setEditForm({ ...editForm, type: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm bg-white">
                                                                <option value="Technology">Technology</option>
                                                                <option value="Process">Process</option>
                                                                <option value="People">People</option>
                                                            </select>
                                                        </div>
                                                        <div><label className="block text-xs font-bold text-indigo-700 mb-1">Category</label><input value={editForm.category || ''} onChange={e => setEditForm({ ...editForm, category: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" placeholder="Architecture, DevOps, etc." /></div>
                                                        <div><label className="block text-xs font-bold text-indigo-700 mb-1">Traceability</label><input value={editForm.traceability || ''} onChange={e => setEditForm({ ...editForm, traceability: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" placeholder="PG-02, SG-01" /></div>
                                                    </div>
                                                </>
                                            ) : (
                                                <>
                                                    <div className="grid grid-cols-12 gap-4">
                                                        <div className="col-span-3 sm:col-span-2"><label className="block text-xs font-bold text-indigo-700 mb-1">ID</label><input value={editForm.id} onChange={e => setEditForm({ ...editForm, id: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" autoFocus /></div>
                                                        <div className="col-span-9 sm:col-span-10"><label className="block text-xs font-bold text-indigo-700 mb-1">Goal / Objective</label><input value={editForm.goal} onChange={e => setEditForm({ ...editForm, goal: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" /></div>
                                                    </div>

                                                    <div><label className="block text-xs font-bold text-indigo-700 mb-1">Functional Requirement / Description</label><textarea value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" rows={2} /></div>

                                                    <div className="grid grid-cols-2 gap-4">
                                                        <div><label className="block text-xs font-bold text-indigo-700 mb-1">Regulatory Basis / Source</label><input value={editForm.regulatory_basis || ''} onChange={e => setEditForm({ ...editForm, regulatory_basis: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" placeholder="e.g. GDPR" /></div>
                                                        <div><label className="block text-xs font-bold text-indigo-700 mb-1">Metric</label><input value={editForm.metric || ''} onChange={e => setEditForm({ ...editForm, metric: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" /></div>
                                                    </div>

                                                    <div><label className="block text-xs font-bold text-indigo-700 mb-1">Rationale / Strategy</label><textarea value={editForm.rationale || ''} onChange={e => setEditForm({ ...editForm, rationale: e.target.value })} className="w-full text-sm border-gray-300 rounded-md focus:ring-indigo-500 focus:border-indigo-500 p-2.5 shadow-sm" rows={2} placeholder="Why is this important?" /></div>
                                                </>
                                            )}
                                        </div>
                                        <div className="flex justify-end space-x-3 mt-6">
                                            <button onClick={cancelEdit} className="px-4 py-2 text-sm text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 flex items-center font-medium shadow-sm">Cancel</button>
                                            <button onClick={() => saveItem(null)} className="px-4 py-2 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center shadow-md font-medium">Add Item</button>
                                        </div>
                                    </div>
                                )}

                                {/* List Items */}
                                {currentItems.map((item, idx) => (
                                    <div key={idx} className={`border rounded-xl transition-all duration-200 ${editingId === item.id ? 'border-indigo-500 shadow-md ring-1 ring-indigo-500 z-10 relative' : 'border-gray-200 hover:border-indigo-300 hover:shadow-md'} bg-white`}>
                                        {editingId === item.id && !isAdding ? (
                                            <div className="p-5 bg-indigo-50/30 rounded-xl">
                                                <div className="grid gap-5">
                                                    {(activeTab === 'complianceRules' || activeTab === 'bestPracticeRules') ? (
                                                        <>
                                                            <div className="grid grid-cols-12 gap-4">
                                                                <div className="col-span-3 sm:col-span-2"><label className="block text-xs font-bold text-gray-500 mb-1">ID</label><input value={editForm.id} onChange={e => setEditForm({ ...editForm, id: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" /></div>
                                                                <div className="col-span-9 sm:col-span-10"><label className="block text-xs font-bold text-gray-500 mb-1">Title</label><input value={editForm.title || ''} onChange={e => setEditForm({ ...editForm, title: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" /></div>
                                                            </div>
                                                            <div><label className="block text-xs font-bold text-gray-500 mb-1">Statement / Description</label><textarea value={editForm.statement} onChange={e => setEditForm({ ...editForm, statement: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" rows={2} /></div>
                                                            <div className="grid grid-cols-3 gap-4">
                                                                <div><label className="block text-xs font-bold text-gray-500 mb-1">Type</label>
                                                                    <select value={editForm.type} onChange={e => setEditForm({ ...editForm, type: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm">
                                                                        <option value="Technology">Technology</option>
                                                                        <option value="Process">Process</option>
                                                                        <option value="People">People</option>
                                                                    </select>
                                                                </div>
                                                                <div><label className="block text-xs font-bold text-gray-500 mb-1">Category</label><input value={editForm.category || ''} onChange={e => setEditForm({ ...editForm, category: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" /></div>
                                                                <div><label className="block text-xs font-bold text-gray-500 mb-1">Traceability</label><input value={editForm.traceability || ''} onChange={e => setEditForm({ ...editForm, traceability: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" /></div>
                                                            </div>
                                                        </>
                                                    ) : (
                                                        <>
                                                            <div className="grid grid-cols-12 gap-4">
                                                                <div className="col-span-3 sm:col-span-2"><label className="block text-xs font-bold text-gray-500 mb-1">ID</label><input value={editForm.id} onChange={e => setEditForm({ ...editForm, id: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" /></div>
                                                                <div className="col-span-9 sm:col-span-10"><label className="block text-xs font-bold text-gray-500 mb-1">Goal / Objective</label><input value={editForm.goal} onChange={e => setEditForm({ ...editForm, goal: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" /></div>
                                                            </div>

                                                            <div><label className="block text-xs font-bold text-gray-500 mb-1">Functional Requirement / Description</label><textarea value={editForm.description} onChange={e => setEditForm({ ...editForm, description: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" rows={2} /></div>

                                                            <div className="grid grid-cols-2 gap-4">
                                                                <div><label className="block text-xs font-bold text-gray-500 mb-1">Regulatory Basis / Source</label><input value={editForm.regulatory_basis || ''} onChange={e => setEditForm({ ...editForm, regulatory_basis: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" placeholder="e.g. GDPR Art 25" /></div>
                                                                <div><label className="block text-xs font-bold text-gray-500 mb-1">Metric</label><input value={editForm.metric || ''} onChange={e => setEditForm({ ...editForm, metric: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" /></div>
                                                            </div>

                                                            <div><label className="block text-xs font-bold text-gray-500 mb-1">Rationale / Strategy</label><textarea value={editForm.rationale || ''} onChange={e => setEditForm({ ...editForm, rationale: e.target.value })} className="w-full text-sm border-gray-300 rounded-md p-2.5 shadow-sm" rows={2} placeholder="Why is this goal important?" /></div>
                                                        </>
                                                    )}
                                                </div>
                                                <div className="flex justify-end space-x-2 mt-4 border-t border-indigo-100 pt-3">
                                                    <button onClick={cancelEdit} className="px-3 py-1.5 text-sm text-gray-600 hover:text-gray-800 flex items-center bg-white border border-gray-300 rounded-lg shadow-sm font-medium"><X className="h-3 w-3 mr-1" /> Cancel</button>
                                                    <button onClick={() => saveItem(idx)} className="px-3 py-1.5 text-sm bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 flex items-center shadow-md font-medium"><Save className="h-3 w-3 mr-1" /> Save Changes</button>
                                                </div>
                                            </div>
                                        ) : (
                                            <div className="p-5 flex justify-between items-start group">
                                                <div className="flex-1">
                                                    {(activeTab === 'complianceRules' || activeTab === 'bestPracticeRules') ? (
                                                        <div>
                                                            <div className="flex items-center mb-2">
                                                                <span className="text-xs font-bold bg-gray-100 text-gray-600 px-2 py-1 rounded mr-3 shadow-sm">{item.id}</span>
                                                                <span className={`text-xs font-bold px-2 py-0.5 rounded-full border ${item.type === 'Technology' ? 'bg-blue-50 text-blue-700 border-blue-100' :
                                                                    item.type === 'Process' ? 'bg-green-50 text-green-700 border-green-100' :
                                                                        'bg-purple-50 text-purple-700 border-purple-100'
                                                                    }`}>{item.type}</span>
                                                                {item.category && <span className="text-xs text-gray-500 ml-2">({item.category})</span>}
                                                            </div>
                                                            {item.title && <h4 className="text-sm font-bold text-gray-900 mb-1">{item.title}</h4>}
                                                            <p className="text-gray-700 text-sm mb-1.5 leading-relaxed">{item.statement}</p>
                                                            {item.traceability && <p className="text-xs text-gray-400 flex items-center mt-2"><span className="font-semibold text-gray-500 mr-1">Trace:</span> {item.traceability}</p>}
                                                        </div>
                                                    ) : (
                                                        <div>
                                                            <div className="flex items-center mb-2">
                                                                <span className="text-xs font-bold bg-gray-100 text-gray-600 px-2 py-1 rounded mr-3 shadow-sm">{item.id}</span>
                                                                <h4 className="text-base font-bold text-gray-900">{item.goal}</h4>
                                                                {item.regulatory_basis && (
                                                                    <span
                                                                        className="ml-auto text-xs bg-indigo-50 text-indigo-700 px-2 py-0.5 rounded border border-indigo-100 font-medium truncate max-w-[150px]"
                                                                        title={item.regulatory_basis.replace(/<br\s*\/?>/gi, '\n')}
                                                                    >
                                                                        {item.regulatory_basis.replace(/<br\s*\/?>/gi, ', ').replace(/\*\*/g, '')}
                                                                    </span>
                                                                )}
                                                            </div>

                                                            {/* Functional / Description */}
                                                            {item.description && (
                                                                <div className="text-sm text-gray-600 mb-3 leading-relaxed">
                                                                    <span className="font-semibold text-gray-700 mr-1">Functional:</span>
                                                                    <span className="inline-block">
                                                                        <ReactMarkdown
                                                                            remarkPlugins={[remarkGfm]}
                                                                            components={{
                                                                                p: ({ node, ...props }) => <span {...props} />
                                                                            }}
                                                                        >
                                                                            {item.description.replace(/<br\s*\/?>/gi, '\n')}
                                                                        </ReactMarkdown>
                                                                    </span>
                                                                </div>
                                                            )}

                                                            {/* Rationale / Strategy */}
                                                            {item.rationale && (
                                                                <div className="mb-3 bg-slate-50 p-2 rounded border border-slate-100">
                                                                    <div className="text-xs text-slate-600">
                                                                        <span className="font-bold text-slate-700 mr-1">Rationale/Strategy:</span>
                                                                        <span className="inline-block">
                                                                            <ReactMarkdown
                                                                                remarkPlugins={[remarkGfm]}
                                                                                components={{
                                                                                    p: ({ node, ...props }) => <span {...props} />
                                                                                }}
                                                                            >
                                                                                {item.rationale.replace(/<br\s*\/?>/gi, '\n')}
                                                                            </ReactMarkdown>
                                                                        </span>
                                                                    </div>
                                                                </div>
                                                            )}

                                                            {item.metric && <div className="flex items-center"><p className="text-xs text-purple-700 bg-purple-50 inline-flex items-center px-2 py-1 rounded border border-purple-100"><span className="font-bold mr-1">Metric:</span> {item.metric}</p></div>}
                                                        </div>
                                                    )}
                                                </div>
                                                <div className="flex space-x-1 opacity-0 group-hover:opacity-100 transition-all duration-200 ml-4 shrink-0">
                                                    <button onClick={() => startEdit(item)} className="p-2 text-gray-400 hover:text-indigo-600 rounded-lg hover:bg-indigo-50 transition-colors" title="Edit">
                                                        <Edit2 className="h-4 w-4" />
                                                    </button>
                                                    <button onClick={() => confirmDelete(idx)} className="p-2 text-gray-400 hover:text-red-600 rounded-lg hover:bg-red-50 transition-colors" title="Delete">
                                                        <Trash2 className="h-4 w-4" />
                                                    </button>
                                                </div>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                <div className="fixed bottom-6 right-6 z-10">
                    <button
                        onClick={() => navigate('/phase3')}
                        disabled={!caseData.progress.phase2}
                        className={`flex items-center px-8 py-3.5 rounded-full text-white font-bold transition-all shadow-xl ${caseData.progress.phase2
                            ? 'bg-gradient-to-r from-green-500 to-green-600 hover:from-green-600 hover:to-green-700 hover:scale-105 hover:shadow-2xl'
                            : 'bg-gray-400 cursor-not-allowed opacity-80'
                            }`}
                    >
                        Proceed to Phase 3 <ChevronRight className="ml-2 h-5 w-5" />
                    </button>
                </div>
            </div>

            {/* Traceability Panel */}
            <TraceabilityPanel
                context={caseData.context}
                businessGoals={caseData.businessGoals}
                compliance={caseData.compliance}
                goals={caseData.goals}
                rulesCatalog={null}
                isMinimized={isPanelMinimized}
                setIsMinimized={setIsPanelMinimized}
            />

            {/* Delete All Confirmation Modal */}
            {showDeleteAllModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
                        <div className="flex items-center mb-4">
                            <AlertCircle className="h-6 w-6 text-red-600 mr-3" />
                            <h3 className="text-lg font-bold text-gray-900">
                                Delete All {activeTab === 'privacy' ? 'Privacy Goals' :
                                    activeTab === 'security' ? 'Security Goals' :
                                        activeTab === 'complianceRules' ? 'Compliance Rules' : 'Best Practice Rules'}?
                            </h3>
                        </div>
                        <p className="text-gray-600 mb-6">
                            Are you sure you want to delete all {activeTab === 'privacy' ? 'privacy goals' :
                                activeTab === 'security' ? 'security goals' :
                                    activeTab === 'complianceRules' ? 'compliance rules' : 'best practice rules'}?
                            This action cannot be undone.
                        </p>
                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setShowDeleteAllModal(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    handleDeleteAllGoals();
                                }}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                            >
                                Delete All
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default Phase2;
