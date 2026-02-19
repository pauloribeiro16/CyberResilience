import { useState, useEffect } from 'react';
import axios from 'axios';
import { Upload, FileText, Check, AlertCircle, Edit2, Save, X, Scale, Building2, ClipboardList, PenTool, Trash2, Briefcase } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';

const Phase1 = () => {
    const navigate = useNavigate();
    const [contextData, setContextData] = useState([]);
    const [complianceData, setComplianceData] = useState([]);

    const [activeSection, setActiveSection] = useState('company'); // 'company' or 'compliance'

    // Company Mode: 'view', 'upload', 'questionnaire'
    const [companyMode, setCompanyMode] = useState('view');

    // Company Context State
    const [companyFile, setCompanyFile] = useState(null);
    const [companyLoading, setCompanyLoading] = useState(false);
    const [companyError, setCompanyError] = useState(null);
    const [editingId, setEditingId] = useState(null);
    const [editForm, setEditForm] = useState({ answer: '', implication: '' });

    // Questionnaire State
    const [questionnaireData, setQuestionnaireData] = useState([]);

    // Compliance Context State
    const [complianceFile, setComplianceFile] = useState(null);
    const [complianceLoading, setComplianceLoading] = useState(false);
    const [complianceError, setComplianceError] = useState(null);
    const [showDeleteContextModal, setShowDeleteContextModal] = useState(false);
    const [showDeleteComplianceModal, setShowDeleteComplianceModal] = useState(false);

    // Standard Questions for Questionnaire Mode
    const standardQuestions = [
        { id: "1", category: "Legal & Regulatory", question: "In which jurisdiction is the organization legally domiciled?" },
        { id: "2", category: "Legal & Regulatory", question: "What is the organization's primary industry sector?" },
        { id: "7", category: "Legal & Regulatory", question: "What is the nature of the system? (SaaS, Mobile, IoT)" },
        { id: "8", category: "Legal & Regulatory", question: "Does the system employ machine learning or AI?" },
        { id: "12", category: "Legal & Regulatory", question: "Are there data retention mandates?" },
        { id: "22", category: "Data Risk", question: "What types of data will be processed? (PII, Financial, etc.)" },
        { id: "25", category: "Data Risk", question: "Must data physically reside in a specific country?" },
        { id: "27", category: "Infrastructure Risk", question: "What is the infrastructure model (On-Prem, Cloud)?" },
        { id: "30", category: "Infrastructure Risk", question: "Will the system use its own IdP or integrate with existing?" },
        { id: "33", category: "Roles & Responsibilities", question: "Does executive leadership understand cyber liability?" },
        { id: "35", category: "Roles & Responsibilities", question: "Has the team received secure coding training?" }
    ];

    useEffect(() => {
        axios.get('/api/case-data')
            .then(res => {
                if (res.data.success) {
                    setContextData(res.data.data.context || []);
                    setComplianceData(res.data.data.compliance || []);

                    // Initialize questionnaire with existing data or defaults
                    if (res.data.data.context && res.data.data.context.length > 0) {
                        setQuestionnaireData(res.data.data.context);
                    } else {
                        const init = standardQuestions.map(q => ({
                            ...q,
                            answer: "",
                            implication: ""
                        }));
                        setQuestionnaireData(init);
                    }

                    if (res.data.data.businessGoals && res.data.data.businessGoals.length > 0) {
                        setBusinessGoals(res.data.data.businessGoals);
                    } else {
                        setBusinessGoals([
                            { id: "BG-01", goal: "Maintain uninterrupted SaaS service availability to retain B2B clients", source: "Q5 (Non-critical but revenue-dependent)" },
                            { id: "BG-02", goal: "Achieve and sustain regulatory compliance to operate in the EU market", source: "Q1 (GDPR jurisdiction)" },
                            { id: "BG-03", goal: "Protect client data to preserve commercial trust and contractual standing", source: "Q10 (Hybrid Controller/Processor role)" },
                            { id: "BG-04", goal: "Ship product fast without introducing compliance debt", source: "Strategic posture (\"Speed to Market\")" }
                        ]);
                    }
                }
            })
            .catch(err => console.error(err));
    }, []);

    const handleCompanyUpload = async () => {
        if (!companyFile) return;
        const formData = new FormData();
        formData.append('file', companyFile);
        formData.append('type', 'company'); // Add type parameter

        setCompanyLoading(true);
        try {
            const response = await axios.post('/api/save-context', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setContextData(response.data.data);
            setQuestionnaireData(response.data.data); // Sync questionnaire state
            setCompanyMode('view');
            setCompanyFile(null);
        } catch (err) {
            console.error(err);
            setCompanyError("Failed to upload.");
        } finally {
            setCompanyLoading(false);
        }
    };

    const handleQuestionnaireSave = async () => {
        try {
            await axios.post('/api/save-context-data', {
                data: questionnaireData
            });
            setContextData(questionnaireData);
            setCompanyMode('view');
        } catch (err) {
            console.error("Failed to save questionnaire", err);
            alert("Failed to save questionnaire.");
        }
    };

    const updateQuestionnaireItem = (index, field, value) => {
        const newData = [...questionnaireData];
        newData[index] = { ...newData[index], [field]: value };
        setQuestionnaireData(newData);
    };

    const saveEdit = async (id) => {
        try {
            await axios.post('/api/update-context', {
                id,
                answer: editForm.answer,
                implication: editForm.implication
            });
            setContextData(prev => prev.map(item =>
                item.id === id ? { ...item, answer: editForm.answer, implication: editForm.implication } : item
            ));
            setEditingId(null);
        } catch (err) {
            console.error("Failed to save update", err);
        }
    };

    const saveComplianceEdit = async (idx) => {
        try {
            await axios.post('/api/update-compliance', {
                index: idx,
                item: editForm
            });
            setComplianceData(prev => prev.map((item, i) => i === idx ? editForm : item));
            setEditingId(null);
        } catch (err) {
            console.error("Failed to save compliance update", err);
            alert("Failed to save. Please check console.");
        }
    };

    const handleComplianceUpload = async () => {
        if (!complianceFile) return;
        const formData = new FormData();
        formData.append('file', complianceFile);
        formData.append('type', 'compliance'); // Add type parameter

        setComplianceLoading(true);
        try {
            const response = await axios.post('/api/save-context', formData, {
                headers: { 'Content-Type': 'multipart/form-data' }
            });
            setComplianceData(response.data.data);
            setComplianceFile(null);
        } catch (err) {
            console.error(err);
            setComplianceError("Failed to upload.");
        } finally {
            setComplianceLoading(false);
        }
    };

    const handleDeleteContext = async () => {
        try {
            await axios.post('/api/delete-context');
            window.location.reload();
        } catch (err) {
            console.error(err);
            alert('Failed to delete company context');
        }
    };

    const handleDeleteCompliance = async () => {
        try {
            await axios.post('/api/delete-compliance');
            window.location.reload();
        } catch (err) {
            console.error(err);
            alert('Failed to delete compliance context');
        }
    };


    // Business Goals
    const [businessGoals, setBusinessGoals] = useState([]);

    const saveBusinessGoalEdit = async (idx) => {
        const newData = [...businessGoals];
        newData[idx] = editForm;

        try {
            await axios.post('/api/save-business-goals', { goals: newData });
            setBusinessGoals(newData);
            setEditingId(null);
        } catch (err) {
            console.error("Failed to save business goal", err);
        }
    };

    const handleSaveAllBusinessGoals = async () => {
        try {
            await axios.post('/api/save-business-goals', { goals: businessGoals });
            alert("Business Goals Saved");
        } catch (err) {
            console.error("Failed to save business goals", err);
        }
    }

    // Group Company Data by Category
    const groupedCompanyData = contextData.reduce((acc, item) => {
        const cat = item.category || 'General';
        if (!acc[cat]) acc[cat] = [];
        acc[cat].push(item);
        return acc;
    }, {});

    return (
        <div className="space-y-6">
            <div className="border-b border-gray-200 pb-4 flex justify-between items-end">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900">Phase 1: Context Establishment</h2>
                    <p className="text-gray-500 mt-1">Define the legal, compliance, and organizational context.</p>
                </div>
                <div className="flex space-x-2">
                    <button
                        onClick={() => setActiveSection('company')}
                        className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium border ${activeSection === 'company' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                    >
                        <Building2 className="h-4 w-4 mr-2" /> Company Context
                    </button>
                    <button
                        onClick={() => setActiveSection('business')}
                        className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium border ${activeSection === 'business' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                    >
                        <Briefcase className="h-4 w-4 mr-2" /> Business Goals
                    </button>
                    <button
                        onClick={() => setActiveSection('compliance')}
                        className={`flex items-center px-4 py-2 rounded-lg text-sm font-medium border ${activeSection === 'compliance' ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                    >
                        <Scale className="h-4 w-4 mr-2" /> Compliance Context
                    </button>
                </div>
            </div>

            {/* --- COMPANY CONTEXT SECTION --- */}
            {activeSection === 'company' && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    {/* View Mode (Default) */}
                    {companyMode === 'view' && (
                        <>
                            {contextData.length === 0 ? (
                                <div className="max-w-xl mx-auto text-center py-12">
                                    <div className="mx-auto h-24 w-24 bg-indigo-50 rounded-full flex items-center justify-center mb-6">
                                        <FileText className="h-10 w-10 text-indigo-600" />
                                    </div>
                                    <h3 className="text-lg font-medium text-gray-900 mb-2">Establish Context</h3>
                                    <p className="text-gray-500 mb-8">Choose how you want to provide company context.</p>

                                    <div className="grid grid-cols-2 gap-4">
                                        <button
                                            onClick={() => setCompanyMode('upload')}
                                            className="flex flex-col items-center justify-center p-6 border-2 border-indigo-100 rounded-xl hover:border-indigo-600 hover:bg-indigo-50 transition-all group"
                                        >
                                            <Upload className="h-8 w-8 text-indigo-400 group-hover:text-indigo-600 mb-3" />
                                            <span className="font-bold text-gray-700 group-hover:text-indigo-700">Upload Markdown</span>
                                            <span className="text-xs text-gray-400 mt-1">Full Response format</span>
                                        </button>

                                        <button
                                            onClick={() => setCompanyMode('questionnaire')}
                                            className="flex flex-col items-center justify-center p-6 border-2 border-purple-100 rounded-xl hover:border-purple-600 hover:bg-purple-50 transition-all group"
                                        >
                                            <ClipboardList className="h-8 w-8 text-purple-400 group-hover:text-purple-600 mb-3" />
                                            <span className="font-bold text-gray-700 group-hover:text-purple-700">Questionnaire</span>
                                            <span className="text-xs text-gray-400 mt-1">Guided Form</span>
                                        </button>
                                    </div>
                                </div>
                            ) : (
                                <div className="space-y-6">
                                    <div className="flex justify-between items-center bg-gray-50 p-4 rounded-lg">
                                        <p className="text-sm text-gray-600">Company context established with <strong>{contextData.length} items</strong>.</p>
                                        <div className="flex space-x-3">
                                            <button onClick={() => setCompanyMode('questionnaire')} className="text-sm text-indigo-600 font-medium hover:underline flex items-center">
                                                <PenTool className="h-4 w-4 mr-1" /> Edit via Questionnaire
                                            </button>
                                            <button onClick={() => setShowDeleteContextModal(true)} className="text-sm text-red-600 font-medium hover:underline flex items-center">
                                                <Trash2 className="h-4 w-4 mr-1" /> Delete All
                                            </button>
                                        </div>
                                    </div>

                                    {Object.entries(groupedCompanyData).map(([category, items]) => (
                                        <div key={category} className="space-y-4">
                                            <h3 className="text-lg font-bold text-gray-800 border-b border-gray-200 pb-2 uppercase tracking-wide">{category}</h3>
                                            <div className="space-y-6">
                                                {items.map((item) => (
                                                    <div key={item.id} className="p-4 border border-gray-100 rounded-lg bg-gray-50 hover:bg-white transition-shadow hover:shadow-sm">
                                                        <div className="flex justify-between items-start mb-3">
                                                            <h4 className="font-semibold text-gray-900 text-sm w-3/4"><span className="text-indigo-500 mr-2">#{item.id}</span>{item.question}</h4>
                                                            {editingId !== item.id && (
                                                                <button onClick={() => { setEditingId(item.id); setEditForm({ answer: item.answer, implication: item.implication }); }} className="text-gray-400 hover:text-indigo-600 p-1"><Edit2 className="h-4 w-4" /></button>
                                                            )}
                                                        </div>
                                                        {editingId === item.id ? (
                                                            <div className="space-y-3 bg-white p-4 rounded border border-indigo-100 shadow-inner">
                                                                <div><label className="block text-xs font-bold text-gray-400 mb-1">ANSWER</label><textarea value={editForm.answer} onChange={(e) => setEditForm({ ...editForm, answer: e.target.value })} className="w-full text-sm p-2 border border-gray-300 rounded focus:ring-2 focus:ring-indigo-500" rows={3} /></div>
                                                                <div><label className="block text-xs font-bold text-indigo-300 mb-1">IMPLICATION</label><textarea value={editForm.implication} onChange={(e) => setEditForm({ ...editForm, implication: e.target.value })} className="w-full text-sm p-2 border border-indigo-200 rounded bg-indigo-50 focus:ring-2 focus:ring-indigo-500" rows={2} /></div>
                                                                <div className="flex justify-end space-x-2"><button onClick={() => setEditingId(null)} className="text-gray-500 px-3 py-1 text-xs"><X className="h-3 w-3 mr-1 inline" /> Cancel</button><button onClick={() => saveEdit(item.id)} className="bg-indigo-600 text-white px-3 py-1 rounded text-xs"><Save className="h-3 w-3 mr-1 inline" /> Save</button></div>
                                                            </div>
                                                        ) : (
                                                            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                                <div className="text-sm text-gray-600 bg-white p-3 rounded border border-gray-200 min-h-[60px]"><span className="font-bold block text-xs text-gray-400 mb-1">ANSWER</span><div className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{(item.answer || "_No answer provided_").replace(/<br\s*\/?>/gi, '\n')}</ReactMarkdown></div></div>
                                                                <div className="text-sm text-indigo-800 bg-indigo-50 p-3 rounded border border-indigo-100 min-h-[60px]"><span className="font-bold block text-xs text-indigo-400 mb-1">IMPLICATION</span><div className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{(item.implication || "_No implication identified_").replace(/<br\s*\/?>/gi, '\n')}</ReactMarkdown></div></div>
                                                            </div>
                                                        )}
                                                    </div>
                                                ))}
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </>
                    )}

                    {/* Upload Mode */}
                    {companyMode === 'upload' && (
                        <div className="max-w-xl mx-auto py-12">
                            <div className="flex justify-between items-center mb-6">
                                <h3 className="text-xl font-bold">Upload Markdown File</h3>
                                <button onClick={() => setCompanyMode('view')} className="text-gray-500 hover:text-gray-700"><X className="h-5 w-5" /></button>
                            </div>
                            <div className="flex flex-col items-center space-y-4 border-2 border-dashed border-gray-200 rounded-xl p-8 bg-gray-50">
                                <input
                                    type="file"
                                    accept=".md"
                                    onChange={(e) => setCompanyFile(e.target.files[0])}
                                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-indigo-50 file:text-indigo-700 hover:file:bg-indigo-100"
                                />
                                <button
                                    onClick={handleCompanyUpload}
                                    disabled={companyLoading || !companyFile}
                                    className={`flex items-center px-6 py-2 rounded-lg text-white font-medium transition-colors ${companyLoading || !companyFile ? 'bg-indigo-300 cursor-not-allowed' : 'bg-indigo-600 hover:bg-indigo-700'}`}
                                >
                                    {companyLoading ? 'Processing...' : (<><Upload className="h-4 w-4 mr-2" /> Upload & Parse</>)}
                                </button>
                            </div>
                        </div>
                    )}

                    {/* Questionnaire Mode */}
                    {companyMode === 'questionnaire' && (
                        <div>
                            <div className="flex justify-between items-center mb-6 border-b border-gray-200 pb-4">
                                <div>
                                    <h3 className="text-xl font-bold flex items-center"><ClipboardList className="h-6 w-6 mr-2 text-purple-600" /> Questionnaire Mode</h3>
                                    <p className="text-gray-500 text-sm">Fill out the key questions to generate your Company Context.</p>
                                </div>
                                <div className="flex space-x-3">
                                    <button onClick={() => setCompanyMode('view')} className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg">Cancel</button>
                                    <button onClick={handleQuestionnaireSave} className="px-6 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 shadow-sm font-medium">Save & Finish</button>
                                </div>
                            </div>

                            <div className="space-y-6">
                                {questionnaireData.map((item, idx) => (
                                    <div key={idx} className="bg-white p-4 rounded-lg border border-gray-200 shadow-sm">
                                        <div className="flex items-start mb-3">
                                            <span className="bg-gray-100 text-gray-600 text-xs font-bold px-2 py-1 rounded mr-3 mt-1">#{item.id}</span>
                                            <div className="flex-1">
                                                <h4 className="font-semibold text-gray-900">{item.question}</h4>
                                                <span className="text-xs text-purple-500 uppercase font-bold tracking-wide">{item.category}</span>
                                            </div>
                                        </div>
                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mt-2">
                                            <div>
                                                <label className="block text-xs font-medium text-gray-500 mb-1">Your Answer</label>
                                                <textarea
                                                    value={item.answer}
                                                    onChange={(e) => updateQuestionnaireItem(idx, 'answer', e.target.value)}
                                                    className="w-full text-sm p-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                                                    rows={3}
                                                    placeholder="Enter details..."
                                                />
                                            </div>
                                            <div>
                                                <label className="block text-xs font-medium text-gray-500 mb-1">Implication (Optional)</label>
                                                <textarea
                                                    value={item.implication}
                                                    onChange={(e) => updateQuestionnaireItem(idx, 'implication', e.target.value)}
                                                    className="w-full text-sm p-3 border border-purple-100 rounded-lg bg-purple-50 focus:ring-2 focus:ring-purple-500 focus:border-purple-500"
                                                    rows={3}
                                                    placeholder="What does this mean for security?"
                                                />
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    )}
                </div>
            )}


            {/* --- BUSINESS GOALS SECTION --- */}
            {activeSection === 'business' && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    <div className="flex justify-between items-center mb-6">
                        <div>
                            <h3 className="text-xl font-bold flex items-center"><Briefcase className="h-6 w-6 mr-2 text-indigo-600" /> Business Goals</h3>
                            <p className="text-gray-500 text-sm">Define high-level business objectives derived from company context.</p>
                        </div>
                        <button onClick={handleSaveAllBusinessGoals} className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 shadow-sm font-medium flex items-center">
                            <Save className="h-4 w-4 mr-2" /> Save All Goals
                        </button>
                    </div>

                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50">
                                <tr>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">BG ID</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business Goal</th>
                                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Derived From</th>
                                    <th className="px-6 py-3 text-right">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-200">
                                {businessGoals.map((row, idx) => (
                                    <tr key={idx}>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-indigo-700">
                                            {editingId === `bg-${idx}` ? (
                                                <input type="text" value={editForm.id} onChange={e => setEditForm({ ...editForm, id: e.target.value })} className="border rounded p-1 w-full" />
                                            ) : row.id}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-900">
                                            {editingId === `bg-${idx}` ? (
                                                <textarea value={editForm.goal} onChange={e => setEditForm({ ...editForm, goal: e.target.value })} className="border rounded p-1 w-full" rows={2} />
                                            ) : row.goal}
                                        </td>
                                        <td className="px-6 py-4 text-sm text-gray-500">
                                            {editingId === `bg-${idx}` ? (
                                                <input type="text" value={editForm.source} onChange={e => setEditForm({ ...editForm, source: e.target.value })} className="border rounded p-1 w-full" />
                                            ) : <span className="italic">{row.source}</span>}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            {editingId === `bg-${idx}` ? (
                                                <div className="flex justify-end space-x-2">
                                                    <button onClick={() => saveBusinessGoalEdit(idx)} className="text-green-600 hover:text-green-900"><Save className="h-4 w-4" /></button>
                                                    <button onClick={() => setEditingId(null)} className="text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>
                                                </div>
                                            ) : (
                                                <div className="flex justify-end space-x-2">
                                                    <button onClick={() => { setEditingId(`bg-${idx}`); setEditForm(row); }} className="text-indigo-600 hover:text-indigo-900"><Edit2 className="h-4 w-4" /></button>
                                                    <button onClick={() => {
                                                        const newData = businessGoals.filter((_, i) => i !== idx);
                                                        setBusinessGoals(newData);
                                                        // Auto-save delete for simplicity or requiring manual save? Let's auto-save or let user click save all.
                                                        // Actually let's just update local state and let them click save all or save individual edit.
                                                        // Better UX: update local state only.
                                                    }} className="text-red-400 hover:text-red-600"><Trash2 className="h-4 w-4" /></button>
                                                </div>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                    <div className="mt-4">
                        <button onClick={() => {
                            const newIdx = businessGoals.length;
                            setBusinessGoals([...businessGoals, { id: `BG-0${newIdx + 1}`, goal: "", source: "" }]);
                            setEditForm({ id: `BG-0${newIdx + 1}`, goal: "", source: "" });
                            setEditingId(`bg-${newIdx}`);
                        }} className="text-sm text-indigo-600 font-medium hover:underline flex items-center">
                            + Add Business Goal
                        </button>
                    </div>
                </div>
            )}

            {/* --- COMPLIANCE CONTEXT SECTION --- */}
            {activeSection === 'compliance' && (
                <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-6">
                    {complianceData.length === 0 ? (
                        <div className="max-w-xl mx-auto text-center py-12">
                            <div className="mx-auto h-24 w-24 bg-purple-50 rounded-full flex items-center justify-center mb-6">
                                <Scale className="h-10 w-10 text-purple-600" />
                            </div>
                            <h3 className="text-lg font-medium text-gray-900 mb-2">Upload Compliance Context</h3>
                            <p className="text-gray-500 mb-6">Upload the markdown table containing the Regulatory Framework analysis.</p>
                            <div className="flex flex-col items-center space-y-4">
                                <input
                                    type="file"
                                    accept=".md"
                                    onChange={(e) => setComplianceFile(e.target.files[0])}
                                    className="block w-full text-sm text-gray-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-sm file:font-semibold file:bg-purple-50 file:text-purple-700 hover:file:bg-purple-100"
                                />
                                <button
                                    onClick={handleComplianceUpload}
                                    disabled={complianceLoading || !complianceFile}
                                    className={`flex items-center px-6 py-2 rounded-lg text-white font-medium transition-colors ${complianceLoading || !complianceFile ? 'bg-purple-300 cursor-not-allowed' : 'bg-purple-600 hover:bg-purple-700'}`}
                                >
                                    {complianceLoading ? 'Processing...' : (<><Upload className="h-4 w-4 mr-2" /> Upload & Parse</>)}
                                </button>
                            </div>
                        </div>
                    ) : (
                        <div className="space-y-4">
                            <div className="flex justify-end">
                                <button onClick={() => setShowDeleteComplianceModal(true)} className="text-sm text-red-600 font-medium hover:underline flex items-center">
                                    <Trash2 className="h-4 w-4 mr-1" /> Delete All Compliance Data
                                </button>
                            </div>
                            <div className="overflow-x-auto">
                                <table className="min-w-full divide-y divide-gray-200">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-10">Act</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Framework</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Applicability</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Classification</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Rationale</th>
                                            <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Implication</th>
                                        </tr>
                                    </thead>
                                    <tbody className="bg-white divide-y divide-gray-200">
                                        {complianceData.map((row, idx) => (
                                            <tr key={idx}>
                                                <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                                    {editingId === `comp-${idx}` ? (
                                                        <div className="flex flex-col space-y-1">
                                                            <button onClick={() => saveComplianceEdit(idx)} className="text-green-600 hover:text-green-800"><Save className="h-4 w-4" /></button>
                                                            <button onClick={() => setEditingId(null)} className="text-gray-400 hover:text-gray-600"><X className="h-4 w-4" /></button>
                                                        </div>
                                                    ) : (
                                                        <button onClick={() => { setEditingId(`comp-${idx}`); setEditForm(row); }} className="text-gray-400 hover:text-indigo-600"><Edit2 className="h-4 w-4" /></button>
                                                    )}
                                                </td>
                                                {editingId === `comp-${idx}` ? (
                                                    <>
                                                        <td className="p-2"><textarea value={editForm.framework} onChange={e => setEditForm({ ...editForm, framework: e.target.value })} className="w-full text-xs border rounded p-1" rows={3} /></td>
                                                        <td className="p-2"><textarea value={editForm.applicability} onChange={e => setEditForm({ ...editForm, applicability: e.target.value })} className="w-full text-xs border rounded p-1" rows={3} /></td>
                                                        <td className="p-2"><textarea value={editForm.classification} onChange={e => setEditForm({ ...editForm, classification: e.target.value })} className="w-full text-xs border rounded p-1" rows={3} /></td>
                                                        <td className="p-2"><textarea value={editForm.drivers} onChange={e => setEditForm({ ...editForm, drivers: e.target.value })} className="w-full text-xs border rounded p-1" rows={4} /></td>
                                                        <td className="p-2"><textarea value={editForm.implication} onChange={e => setEditForm({ ...editForm, implication: e.target.value })} className="w-full text-xs border rounded p-1" rows={4} /></td>
                                                    </>
                                                ) : (
                                                    <>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900"><div className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{row.framework.replace(/<br\s*\/?>/gi, '\n')}</ReactMarkdown></div></td>
                                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500"><div className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{row.applicability.replace(/<br\s*\/?>/gi, '\n')}</ReactMarkdown></div></td>
                                                        <td className="px-6 py-4 text-sm text-gray-500"><div className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{row.classification.replace(/<br\s*\/?>/gi, '\n')}</ReactMarkdown></div></td>
                                                        <td className="px-6 py-4 text-sm text-gray-500 w-1/4"><div className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{row.drivers.replace(/<br\s*\/?>/gi, '\n')}</ReactMarkdown></div></td>
                                                        <td className="px-6 py-4 text-sm text-gray-500 w-1/4"><div className="prose prose-sm"><ReactMarkdown remarkPlugins={[remarkGfm]}>{row.implication.replace(/<br\s*\/?>/gi, '\n')}</ReactMarkdown></div></td>
                                                    </>
                                                )}
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    )}
                </div>
            )}

            <div className="flex justify-end pt-6">
                <button
                    onClick={() => navigate('/phase2')}
                    className="flex items-center px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium shadow-sm"
                >
                    <Check className="mr-2 h-4 w-4" /> Confirm & Proceed to Phase 2
                </button>
            </div>

            {/* Delete Context Confirmation Modal */}
            {showDeleteContextModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
                        <div className="flex items-center mb-4">
                            <AlertCircle className="h-6 w-6 text-red-600 mr-3" />
                            <h3 className="text-lg font-bold text-gray-900">Delete All Company Context?</h3>
                        </div>
                        <p className="text-gray-600 mb-6">
                            Are you sure you want to delete all company context data? This action cannot be undone.
                        </p>
                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setShowDeleteContextModal(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    setShowDeleteContextModal(false);
                                    handleDeleteContext();
                                }}
                                className="px-4 py-2 text-sm font-medium text-white bg-red-600 rounded-md hover:bg-red-700"
                            >
                                Delete All
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Delete Compliance Confirmation Modal */}
            {showDeleteComplianceModal && (
                <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
                    <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4 shadow-xl">
                        <div className="flex items-center mb-4">
                            <AlertCircle className="h-6 w-6 text-red-600 mr-3" />
                            <h3 className="text-lg font-bold text-gray-900">Delete All Compliance Data?</h3>
                        </div>
                        <p className="text-gray-600 mb-6">
                            Are you sure you want to delete all compliance context data? This action cannot be undone.
                        </p>
                        <div className="flex justify-end space-x-3">
                            <button
                                onClick={() => setShowDeleteComplianceModal(false)}
                                className="px-4 py-2 text-sm font-medium text-gray-700 bg-gray-100 rounded-md hover:bg-gray-200"
                            >
                                Cancel
                            </button>
                            <button
                                onClick={() => {
                                    setShowDeleteComplianceModal(false);
                                    handleDeleteCompliance();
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

export default Phase1;
