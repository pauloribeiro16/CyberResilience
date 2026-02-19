import { useState } from 'react';
import { Shield, FileText, Globe, Scale, Lock, ChevronRight, ChevronLeft, Briefcase } from 'lucide-react';

const TraceabilityPanel = ({ context, businessGoals, compliance, goals, rulesCatalog, isMinimized, setIsMinimized }) => {
    // Helper to strip markdown formatting
    const stripMarkdown = (text) => {
        if (!text) return '';
        return text
            .replace(/#{1,6}\s/g, '') // Remove headers
            .replace(/\*\*([^*]+)\*\*/g, '$1') // Remove bold
            .replace(/\*([^*]+)\*/g, '$1') // Remove italics
            .replace(/_([^_]+)_/g, '$1') // Remove underscores
            .replace(/\|/g, '') // Remove table pipes
            .replace(/`([^`]+)`/g, '$1') // Remove code blocks
            .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Remove links  
            .replace(/^\s*[-*+]\s/gm, '') // Remove list markers
            .trim();
    };

    // Extract key company details from context
    const getCompanySummary = () => {
        if (!context || context.length === 0) return null;

        const details = {};
        context.forEach(item => {
            const q = item.question?.toLowerCase() || '';
            const a = item.answer || '';

            if (q.includes('jurisdiction') || q.includes('domiciled')) {
                details.jurisdiction = a;
            } else if (q.includes('sector') || q.includes('industry')) {
                details.sector = a;
            } else if (q.includes('scale') || q.includes('employee')) {
                details.scale = a;
            }
        });

        return details;
    };

    // Get compliance criticality breakdown - only applicable frameworks
    const getComplianceSummary = () => {
        if (!compliance || compliance.length === 0) return null;

        const criticality = {
            Critical: 0,
            High: 0,
            Medium: 0
        };

        const frameworks = [];

        // Filter to only applicable frameworks
        // API data uses 'applicability' field with markdown formatting like "**Standard**", "**Applicable**", "**Exempt**"
        const applicableCompliance = compliance.filter(item => {
            const applicability = (item.applicability || '').replace(/\*\*/g, '').trim().toLowerCase();
            return applicability && applicability !== 'exempt' && applicability !== 'n/a' && applicability !== 'not applicable';
        });

        applicableCompliance.forEach(item => {
            let cleanName = (item.framework || '')
                .replace(/\*\*/g, '')
                .replace(/\*/g, '')
                .replace(/<br\s*\/?>/gi, ' ') // Replace <br> with space
                .replace(/\n/g, ' ')
                .replace(/#{1,6}\s/g, '') // Headers
                .replace(/^\s*[-*+]\s/gm, '') // List markers
                .trim();

            // Allow parenthesis content (e.g. ISO 27001 (2022)) but maybe shorten if too long?
            // For now, just clean.
            // Remove everything in parenthesis for cleaner display? 
            // Often "GDPR (General Data...)" -> "GDPR"
            // cleanName = cleanName.split('(')[0].trim();

            if (cleanName && !frameworks.includes(cleanName)) {
                frameworks.push(cleanName);
            }

            const classification = (item.classification || '').toLowerCase();
            if (classification.includes('critical')) criticality.Critical++;
            if (classification.includes('high')) criticality.High++;
            if (classification.includes('medium')) criticality.Medium++;
        });

        return { frameworks, criticality };
    };

    // Extract clean goal summary from Array or String
    const getGoalSummary = (goalData) => {
        if (!goalData) return null;

        // Handle Array (Phase 2 Refactor)
        if (Array.isArray(goalData)) {
            if (goalData.length === 0) return "No goals defined.";
            // Return top 3 goals as summary
            const topGoals = goalData.slice(0, 3).map(g => g.goal || g.id).join(', ');
            return `${goalData.length} goals defined: ${topGoals}${goalData.length > 3 ? '...' : '.'}`;
        }

        // Handle String (Legacy / Fallback)
        if (typeof goalData === 'string') {
            const cleaned = stripMarkdown(goalData);
            const match = cleaned.match(/^(.{0,150}[.!?])/);
            if (match) return match[1];
            return cleaned.substring(0, 150) + '...';
        }

        return null;
    };

    // Count rules by type - handle Array or String
    // Count rules by type - handle Array or String
    const getRulesSummary = () => {
        const counts = {
            Technology: 0,
            Process: 0,
            People: 0,
            total: 0
        };

        let allRules = [];

        // 1. Check Legacy 'rules' or 'rulesCatalog'
        let legacyRules = goals?.rules;
        if ((!legacyRules || legacyRules.length === 0) && rulesCatalog) {
            legacyRules = rulesCatalog;
        }

        // 2. Add Legacy Rules if array
        if (Array.isArray(legacyRules)) {
            allRules = [...allRules, ...legacyRules];
        }

        // 3. Add New Structure Rules (complianceRules + bestPracticeRules)
        if (goals) {
            if (goals.complianceRules && Array.isArray(goals.complianceRules)) {
                allRules = [...allRules, ...goals.complianceRules];
            }
            if (goals.bestPracticeRules && Array.isArray(goals.bestPracticeRules)) {
                allRules = [...allRules, ...goals.bestPracticeRules];
            }
        }

        // If we still have no rules, try checking if legacyRules was a string (old Markdown format)
        if (allRules.length === 0 && typeof legacyRules === 'string') {
            // Handle String (Legacy Markdown)
            const lines = legacyRules.split('\n');
            const ruleRows = lines.filter(line => line.includes('RULE-') && line.includes('|'));
            // ... parsing logic for string ...
            // For simplicity, let's just return the counts directly here if we match string format
            // But to keep code clean, let's do the string parsing block below if allRules is empty.
        }

        const rulesToProcess = allRules;

        if (rulesToProcess.length === 0 && (!legacyRules || typeof legacyRules !== 'string')) {
            return null;
        }

        // Handle Array (Phase 2 Refactor)
        if (Array.isArray(rulesToProcess)) {
            counts.total = rulesToProcess.length;
            rulesToProcess.forEach(rule => {
                const type = (rule.type || '').toLowerCase();
                if (type.includes('technolog')) counts.Technology++;
                else if (type.includes('process')) counts.Process++;
                else if (type.includes('people')) counts.People++;
            });
            return counts;
        }

        // Handle String (Legacy)
        if (typeof legacyRules === 'string') {
            const lines = legacyRules.split('\n');
            const ruleRows = lines.filter(line => {
                return line.includes('RULE-') && line.includes('|');
            });

            ruleRows.forEach(row => {
                const columns = row.split('|').map(col => col.trim().replace(/\*\*/g, ''));
                const ruleCol = columns.findIndex(col => col.includes('RULE-'));
                if (ruleCol === -1) return;

                counts.total++;
                const typeColumn = columns[ruleCol + 2] || '';

                if (typeColumn.includes('Technolog')) counts.Technology++;
                else if (typeColumn.includes('Process')) counts.Process++;
                else if (typeColumn.includes('People')) counts.People++;
            });
            return counts;
        }

        return counts;
    };

    const companySummary = getCompanySummary();
    const complianceSummary = getComplianceSummary();
    const securitySummary = getGoalSummary(goals?.security);
    const rulesSummary = getRulesSummary();
    const privacySummary = getGoalSummary(goals?.privacy);

    return (
        <div className={`bg-slate-50 border-l border-slate-200 h-full overflow-y-auto fixed right-0 top-0 bottom-0 pt-20 shadow-lg z-10 flex flex-col transition-all duration-300 ${isMinimized ? 'w-12 p-2' : 'w-80 p-4'}`}>
            {/* Toggle Button */}
            <button
                onClick={() => setIsMinimized(!isMinimized)}
                className="absolute top-24 left-2 bg-indigo-600 text-white rounded-full p-1.5 hover:bg-indigo-700 transition-colors shadow-md z-20"
                title={isMinimized ? "Expand Panel" : "Minimize Panel"}
            >
                {isMinimized ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
            </button>

            {!isMinimized && (
                <>
                    <h3 className="text-sm font-bold text-slate-800 uppercase tracking-wider mb-4 border-b border-slate-200 pb-2 flex-shrink-0">
                        Traceability Context
                    </h3>

                    {/* Company Context Summary */}
                    <div className="mb-4 flex-shrink-0">
                        <div className="flex items-center space-x-2 mb-2 text-indigo-700">
                            <Globe className="h-4 w-4" />
                            <h4 className="font-semibold text-sm">Company Context</h4>
                        </div>
                        {companySummary ? (
                            <div className="space-y-2">
                                <p className="text-xs text-slate-600 font-medium">
                                    {context.length} items defined
                                </p>
                                <div className="bg-white p-2 rounded border border-slate-200 space-y-1">
                                    {companySummary.jurisdiction && (
                                        <div className="text-xs">
                                            <span className="font-semibold text-slate-700">Location:</span>{' '}
                                            <span className="text-slate-600">{stripMarkdown(companySummary.jurisdiction).substring(0, 60)}</span>
                                        </div>
                                    )}
                                    {companySummary.sector && (
                                        <div className="text-xs">
                                            <span className="font-semibold text-slate-700">Sector:</span>{' '}
                                            <span className="text-slate-600">{stripMarkdown(companySummary.sector).substring(0, 60)}</span>
                                        </div>
                                    )}
                                    {companySummary.scale && (
                                        <div className="text-xs">
                                            <span className="font-semibold text-slate-700">Scale:</span>{' '}
                                            <span className="text-slate-600">{stripMarkdown(companySummary.scale).substring(0, 60)}</span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 italic">No context defined.</p>
                        )}
                    </div>

                    {/* Business Goals Summary */}
                    <div className="mb-4 flex-shrink-0">
                        <div className="flex items-center space-x-2 mb-2 text-amber-700">
                            <Briefcase className="h-4 w-4" />
                            <h4 className="font-semibold text-sm">Business Goals</h4>
                        </div>
                        {businessGoals && businessGoals.length > 0 ? (
                            <div className="space-y-2">
                                <p className="text-xs text-slate-600 font-medium">
                                    {businessGoals.length} goals defined
                                </p>
                                <div className="bg-white p-2 rounded border border-slate-200">
                                    <ul className="list-disc list-inside text-xs text-slate-600 space-y-1">
                                        {businessGoals.slice(0, 3).map((bg, idx) => (
                                            <li key={idx} className="truncate" title={bg.goal}>
                                                {stripMarkdown(bg.goal)}
                                            </li>
                                        ))}
                                    </ul>
                                    {businessGoals.length > 3 && (
                                        <p className="text-xs text-slate-400 mt-1 pl-3">
                                            + {businessGoals.length - 3} more...
                                        </p>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 italic">No business goals.</p>
                        )}
                    </div>

                    {/* Compliance Context Summary */}
                    <div className="mb-4 flex-shrink-0">
                        <div className="flex items-center space-x-2 mb-2 text-indigo-700">
                            <Scale className="h-4 w-4" />
                            <h4 className="font-semibold text-sm">Compliance Context</h4>
                        </div>
                        {complianceSummary ? (
                            <div className="space-y-2">
                                <p className="text-xs text-slate-600 font-medium">
                                    {complianceSummary.frameworks.length} frameworks
                                </p>
                                <div className="bg-white p-2 rounded border border-slate-200">
                                    <div className="flex flex-wrap gap-1 mb-2">
                                        {complianceSummary.frameworks.slice(0, 4).map((fw, idx) => (
                                            <span key={idx} className="text-xs bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">
                                                {stripMarkdown(fw)}
                                            </span>
                                        ))}
                                        {complianceSummary.frameworks.length > 4 && (
                                            <span className="text-xs text-slate-500">+{complianceSummary.frameworks.length - 4}</span>
                                        )}
                                    </div>
                                    {(complianceSummary.criticality.Critical > 0 || complianceSummary.criticality.High > 0) && (
                                        <div className="text-xs text-slate-600 space-y-0.5">
                                            {complianceSummary.criticality.Critical > 0 && (
                                                <div><span className="font-semibold text-red-600">Critical:</span> {complianceSummary.criticality.Critical}</div>
                                            )}
                                            {complianceSummary.criticality.High > 0 && (
                                                <div><span className="font-semibold text-orange-600">High:</span> {complianceSummary.criticality.High}</div>
                                            )}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 italic">No compliance data.</p>
                        )}
                    </div>

                    {/* Security Goals Summary */}
                    <div className="mb-4 flex-shrink-0">
                        <div className="flex items-center space-x-2 mb-2 text-purple-700">
                            <Shield className="h-4 w-4" />
                            <h4 className="font-semibold text-sm">Security Goals</h4>
                        </div>
                        <div className="bg-white p-2 border border-slate-200 rounded text-xs text-slate-600">
                            {securitySummary ? (
                                <div>{securitySummary}</div>
                            ) : (
                                <p className="text-slate-400 italic">No security goals.</p>
                            )}
                        </div>
                    </div>

                    {/* Rules Catalog Summary */}
                    <div className="mb-4 flex-shrink-0">
                        <div className="flex items-center space-x-2 mb-2 text-blue-700">
                            <FileText className="h-4 w-4" />
                            <h4 className="font-semibold text-sm">Rules Catalog</h4>
                        </div>
                        {rulesSummary && rulesSummary.total > 0 ? (
                            <div className="bg-white p-2 border border-slate-200 rounded">
                                <p className="text-xs text-slate-600 font-medium mb-1">
                                    {rulesSummary.total} rules defined
                                </p>
                                <div className="flex gap-2 flex-wrap">
                                    {rulesSummary.Technology > 0 && (
                                        <span className="text-xs bg-blue-100 text-blue-700 px-2 py-0.5 rounded">
                                            Tech: {rulesSummary.Technology}
                                        </span>
                                    )}
                                    {rulesSummary.Process > 0 && (
                                        <span className="text-xs bg-green-100 text-green-700 px-2 py-0.5 rounded">
                                            Process: {rulesSummary.Process}
                                        </span>
                                    )}
                                    {rulesSummary.People > 0 && (
                                        <span className="text-xs bg-purple-100 text-purple-700 px-2 py-0.5 rounded">
                                            People: {rulesSummary.People}
                                        </span>
                                    )}
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-slate-400 italic bg-white p-2 border border-slate-200 rounded">No rules defined.</p>
                        )}
                    </div>

                    {/* Privacy Goals Summary */}
                    <div className="mb-4 flex-shrink-0">
                        <div className="flex items-center space-x-2 mb-2 text-green-700">
                            <Lock className="h-4 w-4" />
                            <h4 className="font-semibold text-sm">Privacy Goals</h4>
                        </div>
                        <div className="bg-white p-2 border border-slate-200 rounded text-xs text-slate-600">
                            {privacySummary ? (
                                <div>{privacySummary}</div>
                            ) : (
                                <p className="text-slate-400 italic">No privacy goals.</p>
                            )}
                        </div>
                    </div>
                </>
            )}

            {isMinimized && (
                <div className="flex flex-col items-center space-y-4 mt-4">
                    <Globe className="h-5 w-5 text-indigo-600" title="Company Context" />
                    <Briefcase className="h-5 w-5 text-amber-600" title="Business Goals" />
                    <Scale className="h-5 w-5 text-indigo-600" title="Compliance Context" />
                    <Shield className="h-5 w-5 text-purple-600" title="Security Goals" />
                    <FileText className="h-5 w-5 text-blue-600" title="Rules Catalog" />
                    <Lock className="h-5 w-5 text-green-600" title="Privacy Goals" />
                </div>
            )}
        </div>
    );
};

export default TraceabilityPanel;
