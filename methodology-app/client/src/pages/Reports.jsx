import { useState, useEffect } from 'react';
import axios from 'axios';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import plantumlEncoder from 'plantuml-encoder';
import { FileDown, FileText, Printer, ChevronDown, ChevronRight, Loader2, Layers, Briefcase } from 'lucide-react';

// Helper to strip markdown formatting for plain text display (tables)
// Helper to strip markdown symbols but preserve structure
const cleanMd = (text) => text ? text.replace(/\*\*/g, '').replace(/\*/g, '').trim() : '';

// Helper to format text for Markdown Export (newlines -> <br>)
const formatForExport = (text) => {
    if (!text) return '';
    // If it's the specific "Framework" field that might be raw md, we might want to keep it or simple-strip it.
    // For now, assume we strip md for tables.
    return cleanMd(text).replace(/\n/g, '<br>');
};

// Helper to render text with newlines as React elements
const RenderWithBreaks = ({ text }) => {
    if (!text) return null;
    // Split by newline or <br> tags (case insensitive, optional slash)
    return text.split(/(\n|<br\s*\/?>)/gi).map((part, i) => {
        if (part.match(/(\n|<br\s*\/?>)/gi)) {
            return <br key={i} />;
        }
        return <span key={i}>{part}</span>;
    });
};

const Reports = () => {
    const [caseData, setCaseData] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        if (caseData?.compliance) {
            console.log("Compliance Data Debug:", caseData.compliance);
        }
    }, [caseData]);
    const [expandedSections, setExpandedSections] = useState({
        context: true,
        businessGoals: true,
        compliance: true,
        privacy: true,
        security: true,
        rules: true,
        rules: true,
        riskMatrix: true,
        phase3Notes: true,
        iterations: true
    });

    useEffect(() => {
        axios.get('/api/case-data')
            .then(res => {
                if (res.data.success) setCaseData(res.data.data);
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    const toggleSection = (key) => {
        setExpandedSections(prev => ({ ...prev, [key]: !prev[key] }));
    };

    const exportMarkdown = () => {
        if (!caseData) return;

        let md = `# ${caseData.name || 'Project'} — Risk Assessment Report\n\n`;
        md += `**Generated:** ${new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' })}\n\n`;
        md += `---\n\n`;

        // Phase 1: Context
        md += `## Phase 1: Company Context\n\n`;
        if (caseData.context && caseData.context.length > 0) {
            caseData.context.forEach(item => {
                md += `**${item.question}**\n`;
                // Check if formatText exists, if not use cleanMd or just the text
                md += `${item.answer || '_Not answered_'}\n`;
                if (item.implication) {
                    md += `*Implication:* ${item.implication}\n`;
                }
                md += `\n`;
            });
        } else {
            md += `_No context data available._\n\n`;
        }

        // Business Goals
        md += `## Business Goals\n\n`;
        if (caseData.businessGoals && caseData.businessGoals.length > 0) {
            md += `| BG ID | Business Goal | Derived From |\n`;
            md += `|-------|---------------|--------------|\n`;
            caseData.businessGoals.forEach(bg => {
                md += `| ${bg.id} | ${formatForExport(bg.goal)} | ${formatForExport(bg.source)} |\n`;
            });
            md += `\n`;
        } else {
            md += `_No business goals defined._\n\n`;
        }

        // Compliance
        md += `## Compliance Analysis\n\n`;
        if (caseData.compliance && caseData.compliance.length > 0) {
            md += `| Framework | Applicability | Classification | Drivers | Implication |\n`;
            md += `|-----------|--------------|----------------|---------|-------------|\n`;
            caseData.compliance.forEach(item => {
                md += `| ${formatForExport(item.framework)} | ${formatForExport(item.applicability)} | ${formatForExport(item.classification)} | ${formatForExport(item.drivers)} | ${formatForExport(item.implication)} |\n`;
            });
            md += `\n`;
        } else {
            md += `_No compliance data available._\n\n`;
        }

        // Phase 2: Goals
        md += `## Phase 2: Privacy Goals\n\n`;
        if (caseData.goals?.privacy && Array.isArray(caseData.goals.privacy)) {
            caseData.goals.privacy.forEach(g => {
                md += `### ${g.id}: ${g.goal}\n`;
                if (g.description) md += `${formatForExport(g.description)}\n\n`;
                if (g.rationale) md += `**Rationale:** ${formatForExport(g.rationale)}\n\n`;
            });
        } else {
            md += typeof caseData.goals?.privacy === 'string' ? caseData.goals.privacy : '_No privacy goals defined._';
        }
        md += `\n\n`;

        md += `## Phase 2: Security Goals\n\n`;
        if (caseData.goals?.security && Array.isArray(caseData.goals.security)) {
            caseData.goals.security.forEach(g => {
                md += `### ${g.id}: ${g.goal}\n`;
                if (g.description) md += `${formatForExport(g.description)}\n\n`;
                if (g.rationale) md += `**Rationale:** ${formatForExport(g.rationale)}\n\n`;
            });
        } else {
            md += typeof caseData.goals?.security === 'string' ? caseData.goals.security : '_No security goals defined._';
        }
        md += `\n\n`;

        // Rules Catalog
        md += `## Rules Catalog\n\n`;
        const allRules = [
            ...(caseData.goals?.complianceRules || []),
            ...(caseData.goals?.bestPracticeRules || [])
        ];

        if (allRules.length > 0) {
            allRules.forEach(r => {
                md += `### ${r.id} (${r.type})\n`;
                md += `**Title:** ${r.title || 'Untitled'}\n\n`;
                md += `${formatForExport(r.statement)}\n\n`;
            });
        } else {
            md += '_No rules defined._';
        }
        md += `\n\n`;

        // Phase 3: Risk Matrix
        md += `## Phase 3: Risk Matrix\n\n`;
        if (caseData.riskMatrix && caseData.riskMatrix.length > 0) {
            md += `| Rule ID | Threat | Likelihood | Impact | Risk Level | Mitigation |\n`;
            md += `|---------|--------|-----------|--------|-----------|------------|\n`;
            caseData.riskMatrix.forEach(row => {
                md += `| ${row.ruleId || ''} | ${row.threat || ''} | ${row.likelihood || ''} | ${row.impact || ''} | ${row.riskLevel || ''} | ${row.mitigation || ''} |\n`;
            });
            md += `\n`;
        } else {
            md += `_No risk matrix entries._\n\n`;
        }

        // Phase 3: Iterations
        md += `## Phase 3: Iterations\n\n`;
        const loop = caseData.riskLoop || { technology: [], process: [], people: [] };
        // Draft Check
        const draft = caseData.riskLoopDraft;

        if (draft) {
            md += `### Work In Progress (Draft)\n\n`;
            ['technology', 'process', 'people'].forEach(track => {
                const data = draft[track];
                if (data && (data.requirements?.length > 0 || data.notes || data.plantUMLs?.length > 0)) {
                    md += `#### ${track.charAt(0).toUpperCase() + track.slice(1)}\n`;
                    if (data.requirements?.length > 0) {
                        md += `**Requirements**\n`;
                        data.requirements.forEach(req => {
                            md += `- **${req.id}**: ${formatForExport(req.description)}\n`;
                            if (req.rationale) md += `  - *Rationale*: ${formatForExport(req.rationale)}\n`;
                            if (req.traceability) md += `  - *Traceability*: ${req.traceability}\n`;
                        });
                        md += `\n`;
                    }
                    if (data.notes) md += `**Notes:**\n${formatForExport(data.notes)}\n\n`;
                }
            });
            md += `---\n\n`;
        }

        const iterations = [];
        if (loop.technology) loop.technology.forEach(i => iterations.push({ track: 'Technology', ...i }));
        if (loop.process) loop.process.forEach(i => iterations.push({ track: 'Process', ...i }));
        if (loop.people) loop.people.forEach(i => iterations.push({ track: 'People', ...i }));

        if (iterations.length > 0) {
            iterations.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
            iterations.forEach(iter => {
                md += `### ${iter.track} - Iteration ${iter.iteration}\n`;
                md += `**Date:** ${iter.timestamp}\n\n`;

                if (iter.requirements && iter.requirements.length > 0) {
                    md += `#### Requirements\n`;
                    iter.requirements.forEach(req => {
                        md += `- **${req.id}**: ${formatForExport(req.description)}\n`;
                        if (req.rationale) md += `  - *Rationale*: ${formatForExport(req.rationale)}\n`;
                        if (req.traceability) md += `  - *Traceability*: ${req.traceability}\n`;
                    });
                    md += `\n`;
                }

                if (iter.notes) {
                    md += `#### Notes\n`;
                    md += `${formatForExport(iter.notes)}\n\n`;
                }

                if (iter.plantUMLs && iter.plantUMLs.length > 0) {
                    md += `#### Diagrams\n`;
                    iter.plantUMLs.forEach(diag => {
                        md += `**${diag.name}**\n\n`;
                        const url = `http://www.plantuml.com/plantuml/svg/${plantumlEncoder.encode(diag.code)}`;
                        md += `![${diag.name}](${url})\n\n`;
                    });
                }
            });
        } else {
            md += `_No iterations recorded._\n\n`;
        }


        md += `---\n\n`;
        md += `_Report generated by RiskMethod._\n`;

        const blob = new Blob([md], { type: 'text/markdown' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = `${caseData.name || 'project'}_report_${new Date().toISOString().split('T')[0]}.md`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
    };

    const handlePrint = () => {
        window.print();
    };

    if (loading) {
        return (
            <div className="flex items-center justify-center h-64">
                <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
                <span className="ml-3 text-gray-500">Loading report data...</span>
            </div>
        );
    }

    if (!caseData) {
        return (
            <div className="text-center py-16 text-gray-500">
                <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No project data available. Complete Phase 1 to generate a report.</p>
            </div>
        );
    }

    const SectionHeader = ({ title, sectionKey, icon: Icon }) => (
        <button
            onClick={() => toggleSection(sectionKey)}
            className="w-full flex items-center justify-between py-4 px-6 bg-gradient-to-r from-slate-50 to-white border border-slate-200 rounded-xl hover:from-indigo-50 hover:to-white transition-all group"
        >
            <div className="flex items-center space-x-3">
                {Icon && <Icon className="h-5 w-5 text-indigo-500" />}
                <h2 className="text-lg font-semibold text-gray-800">{title}</h2>
            </div>
            {expandedSections[sectionKey] ?
                <ChevronDown className="h-5 w-5 text-gray-400 group-hover:text-indigo-500" /> :
                <ChevronRight className="h-5 w-5 text-gray-400 group-hover:text-indigo-500" />
            }
        </button>
    );

    // Prepare combined rules
    const allRules = [
        ...(caseData.goals?.complianceRules || []),
        ...(caseData.goals?.bestPracticeRules || [])
    ];

    return (
        <div className="max-w-5xl mx-auto print-report">
            {/* Header */}
            <div className="mb-8">
                <div className="flex items-center justify-between mb-4">
                    <div>
                        <h1 className="text-3xl font-bold text-gray-900">
                            {caseData.name || 'Project'} — Report
                        </h1>
                        <p className="text-gray-500 mt-1">
                            Comprehensive risk assessment report across all phases
                        </p>
                    </div>
                    <div className="flex items-center space-x-3 no-print">
                        <button
                            onClick={exportMarkdown}
                            className="flex items-center space-x-2 px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition-colors shadow-sm text-sm font-medium"
                        >
                            <FileDown className="h-4 w-4" />
                            <span>Export Markdown</span>
                        </button>
                        <button
                            onClick={handlePrint}
                            className="flex items-center space-x-2 px-4 py-2 bg-white text-gray-700 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors shadow-sm text-sm font-medium"
                        >
                            <Printer className="h-4 w-4" />
                            <span>Print / PDF</span>
                        </button>
                    </div>
                </div>
                <div className="bg-gradient-to-r from-indigo-500 to-purple-500 rounded-xl p-6 text-white shadow-lg">
                    <div className="grid grid-cols-3 gap-6">
                        <div>
                            <p className="text-indigo-200 text-sm">Project</p>
                            <p className="text-lg font-semibold">{caseData.name || 'Default Project'}</p>
                        </div>
                        <div>
                            <p className="text-indigo-200 text-sm">Progress</p>
                            <p className="text-lg font-semibold">
                                {caseData.progress?.phase1 ? '✓' : '○'} Phase 1{' '}
                                {caseData.progress?.phase2 ? '✓' : '○'} Phase 2
                            </p>
                        </div>
                        <div>
                            <p className="text-indigo-200 text-sm">Generated</p>
                            <p className="text-lg font-semibold">{new Date().toLocaleDateString()}</p>
                        </div>
                    </div>
                </div>
            </div>

            {/* Sections */}
            <div className="space-y-4">
                {/* Phase 1: Company Context */}
                <div>
                    <SectionHeader title="Phase 1: Company Context" sectionKey="context" />
                    {expandedSections.context && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                            {caseData.context && caseData.context.length > 0 ? (
                                <div className="space-y-4">
                                    {caseData.context.map((item, idx) => (
                                        <div key={idx} className="border-b border-gray-100 pb-4 last:border-b-0 last:pb-0">
                                            <p className="text-sm font-medium text-gray-700">{item.question}</p>
                                            <div className="text-gray-900 mt-1 prose prose-sm max-w-none">
                                                {item.answer ? <ReactMarkdown remarkPlugins={[remarkGfm]}>{item.answer}</ReactMarkdown> : <span className="text-gray-400 italic">_Not answered_</span>}
                                            </div>
                                            {item.implication && (
                                                <div className="mt-2 bg-indigo-50 border border-indigo-100 rounded-md p-3">
                                                    <p className="text-xs font-bold text-indigo-500 uppercase mb-1">Implication</p>
                                                    <div className="text-indigo-900 text-sm">
                                                        <RenderWithBreaks text={cleanMd(item.implication)} />
                                                    </div>
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-400 italic">No context data available.</p>
                            )}
                        </div>
                    )}
                </div>

                <div>
                    <SectionHeader title="Business Goals" sectionKey="businessGoals" icon={Briefcase} />
                    {expandedSections.businessGoals && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                            {caseData.businessGoals && caseData.businessGoals.length > 0 ? (
                                <div className="overflow-x-auto">
                                    <table className="min-w-full divide-y divide-gray-200">
                                        <thead className="bg-gray-50">
                                            <tr>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">BG ID</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Business Goal</th>
                                                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Derived From</th>
                                            </tr>
                                        </thead>
                                        <tbody className="bg-white divide-y divide-gray-200">
                                            {caseData.businessGoals.map((row, idx) => (
                                                <tr key={idx}>
                                                    <td className="px-6 py-4 whitespace-nowrap text-sm font-bold text-indigo-700">{row.id}</td>
                                                    <td className="px-6 py-4 text-sm text-gray-900">{row.goal}</td>
                                                    <td className="px-6 py-4 text-sm text-gray-500 italic">{row.source}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            ) : (
                                <p className="text-gray-400 italic">No business goals defined.</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Compliance Analysis */}
                <div>
                    <SectionHeader title="Compliance Analysis" sectionKey="compliance" />
                    {expandedSections.compliance && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                            {caseData.compliance && caseData.compliance.length > 0 ? (
                                <div className="space-y-4">
                                    {caseData.compliance.map((item, idx) => (
                                        <div key={idx} className="border border-gray-100 rounded-lg p-4">
                                            <div className="flex items-start justify-between mb-3">
                                                <div className="prose prose-sm max-w-none font-medium text-gray-900">
                                                    {item.framework ? <RenderWithBreaks text={cleanMd(item.framework)} /> : null}
                                                </div>
                                                <span className="px-3 py-1 rounded-full text-xs font-medium bg-indigo-100 text-indigo-700 whitespace-nowrap ml-4">
                                                    <RenderWithBreaks text={cleanMd(item.applicability)} />
                                                </span>
                                            </div>
                                            <div className="grid grid-cols-2 gap-4 text-sm">
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500 uppercase mb-1">Classification</p>
                                                    <div className="prose prose-sm max-w-none text-gray-700">
                                                        {item.classification ? <RenderWithBreaks text={cleanMd(item.classification)} /> : <span className="text-gray-400">_N/A_</span>}
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500 uppercase mb-1">Reference</p>
                                                    <div className="text-gray-700">
                                                        <RenderWithBreaks text={cleanMd(item.reference)} />
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500 uppercase mb-1">Drivers</p>
                                                    <div className="prose prose-sm max-w-none text-gray-700">
                                                        {item.drivers ? <RenderWithBreaks text={cleanMd(item.drivers)} /> : <span className="text-gray-400">_N/A_</span>}
                                                    </div>
                                                </div>
                                                <div>
                                                    <p className="text-xs font-medium text-gray-500 uppercase mb-1">Implication</p>
                                                    <div className="prose prose-sm max-w-none text-gray-700">
                                                        {item.implication ? <RenderWithBreaks text={cleanMd(item.implication)} /> : <span className="text-gray-400">_N/A_</span>}
                                                    </div>
                                                </div>
                                            </div>
                                        </div>
                                    ))}
                                </div>
                            ) : (
                                <p className="text-gray-400 italic">No compliance data available.</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Privacy Goals */}
                <div>
                    <SectionHeader title="Phase 2: Privacy Goals" sectionKey="privacy" />
                    {expandedSections.privacy && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm prose prose-sm max-w-none">
                            {caseData.goals?.privacy ? (
                                typeof caseData.goals.privacy === 'string' ? (
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{caseData.goals.privacy}</ReactMarkdown>
                                ) : (
                                    // Handle structured array
                                    <div className="space-y-6">
                                        {Array.isArray(caseData.goals.privacy) && caseData.goals.privacy.map((g, i) => (
                                            <div key={i} className="border border-gray-200 rounded-lg p-4 bg-slate-50/50">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h4 className="font-bold text-gray-900"><span className="text-gray-500 mr-2">{g.id}</span> {g.goal}</h4>
                                                    {g.regulatory_basis && <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">{g.regulatory_basis}</span>}
                                                </div>
                                                {g.description && (
                                                    <div className="text-sm text-gray-700 mb-2">
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{g.description}</ReactMarkdown>
                                                    </div>
                                                )}
                                                {g.rationale && (
                                                    <div className="text-xs bg-white p-2 rounded border border-gray-200 text-gray-600">
                                                        <span className="font-semibold text-gray-700 block mb-1">Rationale:</span>
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{g.rationale}</ReactMarkdown>
                                                    </div>
                                                )}
                                                {g.metric && <p className="text-xs text-purple-600 mt-2"><span className="font-semibold">Metric:</span> {g.metric}</p>}
                                            </div>
                                        ))}
                                    </div>
                                )
                            ) : (
                                <p className="text-gray-400 italic">No privacy goals defined.</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Security Goals */}
                <div>
                    <SectionHeader title="Phase 2: Security Goals" sectionKey="security" />
                    {expandedSections.security && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm prose prose-sm max-w-none">
                            {caseData.goals?.security ? (
                                typeof caseData.goals.security === 'string' ? (
                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{caseData.goals.security}</ReactMarkdown>
                                ) : (
                                    <div className="space-y-6">
                                        {Array.isArray(caseData.goals.security) && caseData.goals.security.map((g, i) => (
                                            <div key={i} className="border border-gray-200 rounded-lg p-4 bg-slate-50/50">
                                                <div className="flex items-center justify-between mb-2">
                                                    <h4 className="font-bold text-gray-900"><span className="text-gray-500 mr-2">{g.id}</span> {g.goal}</h4>
                                                    {g.regulatory_basis && <span className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">{g.regulatory_basis}</span>}
                                                </div>
                                                {g.description && (
                                                    <div className="text-sm text-gray-700 mb-2">
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{g.description}</ReactMarkdown>
                                                    </div>
                                                )}
                                                {g.rationale && (
                                                    <div className="text-xs bg-white p-2 rounded border border-gray-200 text-gray-600">
                                                        <span className="font-semibold text-gray-700 block mb-1">Strategy/Rationale:</span>
                                                        <ReactMarkdown remarkPlugins={[remarkGfm]}>{g.rationale}</ReactMarkdown>
                                                    </div>
                                                )}
                                                {g.metric && <p className="text-xs text-purple-600 mt-2"><span className="font-semibold">Metric:</span> {g.metric}</p>}
                                            </div>
                                        ))}
                                    </div>
                                )
                            ) : (
                                <p className="text-gray-400 italic">No security goals defined.</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Rules Catalog */}
                <div>
                    <SectionHeader title="Rules Catalog" sectionKey="rules" />
                    {expandedSections.rules && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm prose prose-sm max-w-none">
                            {allRules.length > 0 ? (
                                <ul className="list-none pl-0 space-y-4">
                                    {allRules.map((r, i) => (
                                        <li key={i} className="border border-gray-100 rounded-lg p-4 bg-gray-50">
                                            <div className="flex items-center mb-2">
                                                <span className="font-bold text-indigo-700 mr-2">{r.id}</span>
                                                <span className="text-xs bg-gray-200 text-gray-700 px-2 py-1 rounded-full">{r.type}</span>
                                                {r.title && <span className="ml-2 font-semibold text-gray-900">{r.title}</span>}
                                            </div>
                                            <div className="text-gray-700 text-sm">
                                                <ReactMarkdown remarkPlugins={[remarkGfm]}>{r.statement}</ReactMarkdown>
                                            </div>
                                        </li>
                                    ))}
                                </ul>
                            ) : (
                                <p className="text-gray-400 italic">No rules defined.</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Risk Matrix */}
                <div>
                    <SectionHeader title="Phase 3: Risk Matrix" sectionKey="riskMatrix" />
                    {expandedSections.riskMatrix && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                            {caseData.riskMatrix && caseData.riskMatrix.length > 0 ? (
                                <table className="w-full text-sm">
                                    <thead className="bg-gray-50">
                                        <tr>
                                            <th className="text-left px-3 py-3 font-medium text-gray-600 rounded-l-lg">Rule ID</th>
                                            <th className="text-left px-3 py-3 font-medium text-gray-600">Threat</th>
                                            <th className="text-left px-3 py-3 font-medium text-gray-600">Likelihood</th>
                                            <th className="text-left px-3 py-3 font-medium text-gray-600">Impact</th>
                                            <th className="text-left px-3 py-3 font-medium text-gray-600">Risk Level</th>
                                            <th className="text-left px-3 py-3 font-medium text-gray-600 rounded-r-lg">Mitigation</th>
                                        </tr>
                                    </thead>
                                    <tbody className="divide-y divide-gray-100">
                                        {caseData.riskMatrix.map((row, idx) => (
                                            <tr key={idx}>
                                                <td className="px-3 py-3 font-mono text-xs font-medium text-indigo-600">{row.ruleId}</td>
                                                <td className="px-3 py-3 text-gray-900">
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{row.threat}</ReactMarkdown>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${row.likelihood === 'High' ? 'bg-red-100 text-red-700' :
                                                        row.likelihood === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                                                            'bg-green-100 text-green-700'
                                                        }`}>
                                                        {row.likelihood}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${row.impact === 'High' ? 'bg-red-100 text-red-700' :
                                                        row.impact === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                                                            'bg-green-100 text-green-700'
                                                        }`}>
                                                        {row.impact}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3">
                                                    <span className={`px-2 py-1 rounded-full text-xs font-medium ${row.riskLevel === 'Critical' ? 'bg-red-100 text-red-700' :
                                                        row.riskLevel === 'High' ? 'bg-orange-100 text-orange-700' :
                                                            row.riskLevel === 'Medium' ? 'bg-yellow-100 text-yellow-700' :
                                                                'bg-green-100 text-green-700'
                                                        }`}>
                                                        {row.riskLevel}
                                                    </span>
                                                </td>
                                                <td className="px-3 py-3 text-gray-700 text-xs">
                                                    <ReactMarkdown remarkPlugins={[remarkGfm]}>{row.mitigation}</ReactMarkdown>
                                                </td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            ) : (
                                <p className="text-gray-400 italic">No risk matrix entries yet. Complete Phase 3 to populate this section.</p>
                            )}
                        </div>
                    )}
                </div>

                {/* Phase 3: Iterations & Diagrams */}
                <div>
                    <SectionHeader title="Phase 3: Iterations & Diagrams" sectionKey="iterations" icon={Layers} />
                    {expandedSections.iterations && (
                        <div className="mt-2 bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
                            {(() => {
                                const loop = caseData.riskLoop || { technology: [], process: [], people: [] };
                                const draft = caseData.riskLoopDraft;

                                const iterations = [];
                                if (loop.technology) loop.technology.forEach(i => iterations.push({ track: 'Technology', ...i }));
                                if (loop.process) loop.process.forEach(i => iterations.push({ track: 'Process', ...i }));
                                if (loop.people) loop.people.forEach(i => iterations.push({ track: 'People', ...i }));

                                const hasDraft = draft && ['technology', 'process', 'people'].some(t => {
                                    const d = draft[t];
                                    return d && (d.requirements?.length > 0 || d.notes || d.plantUMLs?.length > 0);
                                });

                                if (iterations.length === 0 && !hasDraft) {
                                    return <p className="text-gray-400 italic">No iterations recorded yet.</p>;
                                }

                                // Sort by latest first
                                iterations.sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));

                                return (
                                    <div className="space-y-8">
                                        {/* Draft Section */}
                                        {hasDraft && (
                                            <div className="border border-indigo-200 bg-indigo-50/50 rounded-xl p-5 mb-8">
                                                <h3 className="font-bold text-lg text-indigo-800 mb-4 flex items-center">
                                                    <span className="bg-indigo-600 text-white text-xs px-2 py-1 rounded mr-2 uppercase tracking-wide">Draft</span>
                                                    Work In Progress
                                                </h3>
                                                <div className="space-y-6">
                                                    {['technology', 'process', 'people'].map(track => {
                                                        const data = draft[track];
                                                        if (!data || (!data.requirements?.length && !data.notes && !data.plantUMLs?.length)) return null;

                                                        return (
                                                            <div key={track} className="bg-white p-4 rounded-lg border border-indigo-100 shadow-sm">
                                                                <h4 className="font-bold text-gray-800 uppercase text-xs mb-3 border-b border-gray-100 pb-2 tracking-wider">{track}</h4>

                                                                {/* Requirements */}
                                                                {data.requirements?.length > 0 && (
                                                                    <div className="mb-4">
                                                                        <h5 className="font-semibold text-gray-700 text-sm mb-2">Requirements</h5>
                                                                        <ul className="list-none space-y-2">
                                                                            {data.requirements.map((req, i) => (
                                                                                <li key={i} className="text-sm bg-gray-50 p-2 rounded border border-gray-100">
                                                                                    <div className="flex items-center gap-2 mb-1">
                                                                                        <span className="font-bold text-indigo-700">{req.id}</span>
                                                                                        {req.traceability && <span className="text-[10px] bg-gray-200 px-1 rounded text-gray-600 font-mono">{req.traceability}</span>}
                                                                                    </div>
                                                                                    <p className="text-gray-800">{req.description}</p>
                                                                                    {req.rationale && <p className="text-xs text-gray-500 italic mt-1 border-l-2 border-indigo-200 pl-2">{req.rationale}</p>}
                                                                                </li>
                                                                            ))}
                                                                        </ul>
                                                                    </div>
                                                                )}

                                                                {/* Notes */}
                                                                {data.notes && (
                                                                    <div className="text-sm text-gray-600 mb-4">
                                                                        <span className="font-semibold text-gray-700 block mb-1">Notes:</span>
                                                                        <div className="whitespace-pre-wrap">{data.notes}</div>
                                                                    </div>
                                                                )}

                                                                {/* Diagrams */}
                                                                {data.plantUMLs && data.plantUMLs.length > 0 && (
                                                                    <div>
                                                                        <h4 className="font-semibold text-gray-800 text-sm mb-2">Diagrams</h4>
                                                                        <div className="grid grid-cols-1 gap-2">
                                                                            {data.plantUMLs.map((diag, dIdx) => (
                                                                                <div key={dIdx} className="border border-gray-100 rounded p-2">
                                                                                    <p className="text-xs font-medium text-center mb-1">{diag.name}</p>
                                                                                    <div className="flex justify-center">
                                                                                        <img
                                                                                            src={`http://www.plantuml.com/plantuml/svg/${plantumlEncoder.encode(diag.code)}`}
                                                                                            alt={diag.name}
                                                                                            className="max-h-32 object-contain"
                                                                                        />
                                                                                    </div>
                                                                                </div>
                                                                            ))}
                                                                        </div>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        );
                                                    })}
                                                </div>
                                            </div>
                                        )}

                                        {iterations.map((iter, idx) => (
                                            <div key={idx} className="border border-gray-200 rounded-xl p-5 bg-gray-50/50">
                                                <div className="flex justify-between items-center mb-4 border-b border-gray-200 pb-2">
                                                    <h3 className="font-bold text-lg text-indigo-700">{iter.track} — Iteration {iter.iteration}</h3>
                                                    <span className="text-xs text-gray-500">{iter.timestamp}</span>
                                                </div>

                                                {/* Requirements */}
                                                {iter.requirements && iter.requirements.length > 0 && (
                                                    <div className="mb-4">
                                                        <h4 className="font-semibold text-gray-800 mb-2">Requirements</h4>
                                                        <ul className="list-none space-y-3">
                                                            {iter.requirements.map((req, rIdx) => (
                                                                <li key={rIdx} className="text-sm text-gray-700 bg-white p-3 rounded border border-gray-200">
                                                                    <div className="flex justify-between items-start mb-1">
                                                                        <span className="font-bold text-indigo-900">{req.id}</span>
                                                                        {req.traceability && <span className="text-xs bg-gray-100 px-2 py-0.5 rounded text-gray-600 font-mono">Trace: {req.traceability}</span>}
                                                                    </div>
                                                                    <div className="mb-2">{req.description}</div>
                                                                    {req.rationale && (
                                                                        <div className="text-xs text-gray-500 italic border-l-2 border-indigo-200 pl-2">
                                                                            {req.rationale}
                                                                        </div>
                                                                    )}
                                                                </li>
                                                            ))}
                                                        </ul>
                                                    </div>
                                                )}

                                                {/* Notes */}
                                                {iter.notes && (
                                                    <div className="mb-4">
                                                        <h4 className="font-semibold text-gray-800 mb-2">Notes</h4>
                                                        <div className="bg-white p-3 rounded border border-gray-200 text-sm text-gray-700 whitespace-pre-wrap">
                                                            {iter.notes}
                                                        </div>
                                                    </div>
                                                )}

                                                {/* Diagrams */}
                                                {iter.plantUMLs && iter.plantUMLs.length > 0 && (
                                                    <div>
                                                        <h4 className="font-semibold text-gray-800 mb-3">Diagrams</h4>
                                                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                                                            {iter.plantUMLs.map((diag, dIdx) => (
                                                                <div key={dIdx} className="border border-gray-200 bg-white rounded-lg p-3 shadow-sm">
                                                                    <p className="font-medium text-sm text-center mb-2">{diag.name}</p>
                                                                    <div className="flex justify-center">
                                                                        <img
                                                                            src={`http://www.plantuml.com/plantuml/svg/${plantumlEncoder.encode(diag.code)}`}
                                                                            alt={diag.name}
                                                                            className="max-h-64 object-contain"
                                                                        />
                                                                    </div>
                                                                </div>
                                                            ))}
                                                        </div>
                                                    </div>
                                                )}
                                            </div>
                                        ))}
                                    </div>
                                );
                            })()}
                        </div>
                    )}
                </div>
            </div>

            {/* Print Styles */}
            <style>{`
                @media print {
                    .no-print { display: none !important; }
                    .print-report { max-width: 100% !important; }
                    aside, nav, header { display: none !important; }
                    body { font-size: 12px; }
                }
            `}</style>
        </div>
    );
};

export default Reports;
