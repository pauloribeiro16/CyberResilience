import { useState, useEffect } from 'react';
import axios from 'axios';
import { ArrowRight, Shield, Globe, Users, Lock, FileText, CheckCircle, AlertTriangle, Layers, BarChart3, Database, Scale, ZoomIn, X } from 'lucide-react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';
import plantumlEncoder from 'plantuml-encoder';
const StatCard = ({ label, value, subtext, icon: Icon, color }) => (
    <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-start space-x-4">
        <div className={`p-3 rounded-lg ${color}`}>
            <Icon className="h-6 w-6 text-white" />
        </div>
        <div>
            <p className="text-sm font-medium text-gray-500">{label}</p>
            <h4 className="text-2xl font-bold text-gray-900">{value}</h4>
            {subtext && <p className="text-xs text-gray-400 mt-1">{subtext}</p>}
        </div>
    </div>
);

const Home = () => {
    const [data, setData] = useState({ progress: {}, stats: {} });
    const [loading, setLoading] = useState(true);
    const [showLightbox, setShowLightbox] = useState(false);

    useEffect(() => {
        axios.get('/api/case-data')
            .then(res => {
                if (res.data.success) setData(res.data.data);
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    const { progress, stats } = data;
    const profile = stats?.regulatoryProfile || { applicable: [], criticality: {} };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading Dashboard...</div>;



    // New PlantUML Diagram
    const diagramCode = `@startuml
skinparam shadowing false
skinparam monochrome true
skinparam responseMessageBelowArrow true
skinparam maxMessageSize 160
skinparam ParticipantPadding 20
skinparam BoxPadding 10

title The Secure-by-Design Risk Framework

participant "Phase 1:\\nContext" as P1
participant "Phase 2:\\nGoals & Rules" as P2

box "Phase 3: Adaptive Refinement Tracks" #White
    participant "Technology" as Tech
    participant "Process" as Proc
    participant "People" as Ppl
    participant "Traceability" as Matrix
    participant "Risk Process" as Risk
end box

participant "Phase 4:\\nIntegration" as P4

== Phase 1: Context Establishment ==
P1 -> P1 : 1. Define Company Context
P1 -> P1 : 2. Define Compliance Context
P1 -> P2 : 3. Context Established

== Phase 2: Goal Definition ==
P2 -> P2 : 1. Define Privacy Goals
P2 -> P2 : 2. Define Security Goals
P2 -> P2 : 3. Build Rules Catalog
P2 -> Tech : 4. Input Technical Requirements
P2 -> Proc : 5. Input Policy Requirements
P2 -> Ppl : 6. Input Cultural Requirements

== Phase 3: Iterative Risk-Based Refinement ==
loop Until Risk is Accepted


    par Traks


        group Technology 
            Tech -> Tech : 1. Compliance Analysis (vs Tech Rules)
            Tech -> Tech : 2. Define Security Measures (Nodes)
            Tech -> Tech : 3. Functional Decomposition
            Tech -> Matrix : 4. Functional Tree Struture
        end
        group Process Track 
            Proc -> Proc : 1. Identify Operational Gaps\\n(Missing Workflows/Policies?)
            Proc -> Proc : 2. Classify Gap Type\\n(Procedure, Policy, Contract, Checklist?)
            Proc -> Proc : 3. Compliance Analysis\\n(Validate vs Proc Rules)
            Proc -> Proc : 4. Define Artifact\\n(Create Flowchart/Doc)
            
            opt Cross-Track Signal
                Proc -> Tech : 5. Request Tech Enabler\\n(e.g., "Need Logs for Incident Rep")
            end
            
            Proc -> Matrix : 6. Output: Procedures & Policies
        end


        group People
            Ppl -> Ppl : 1. Assess Human Capability
            Ppl -> Ppl : 2. Classify (Training/Role?)
            Ppl -> Ppl : 3. Define Governance Measure

            opt Signal: Need Process Support
                Ppl -> Proc : 4. Request (e.g., Scheduling)
            end

            Ppl -> Matrix : 5. Output: Training/RACI Pack
        end
    end

    group Integration & Risk Analysis
        Matrix -> Matrix : 1. Assemble Composite Security Measure
        Matrix -> Risk : 2. Submit Integrated Model
        Risk -> Risk : 3. Risk Assessment
        Risk -> Risk : 4. Risk Analysis
    end
    
    alt Risk > Tolerance
    group Mitigation Distribution
        Risk -> Matrix : 1. New Requirements
        Matrix -> Tech : 2. Update Tech Controls
        Matrix -> Proc : 3. Update Procedures
        Matrix -> Ppl : 4. Update Roles/Training
    end
    else Risk Accepted
        Risk -> P4 : [Trigger Phase 4]
    end

end

== Phase 4: Finalization ==
P4 -> P4 : 1. Integrate with 4SRS
note right of P4
  **Final Output Triad:**
  1. Validated Architecture
  2. Operational Procedures
  3. Governance/Training Pack
  (Ready for 4SRS Integration)
end note

@enduml`;

    const diagramUrl = `http://www.plantuml.com/plantuml/svg/${plantumlEncoder.encode(diagramCode)}`;

    return (
        <div className="space-y-8">
            <div className="flex justify-between items-end">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900">Project Dashboard</h1>
                    <p className="text-gray-500 mt-1">Overview of {data.name || 'Current Project'}</p>
                </div>
                <div className="text-sm text-gray-400">
                    Last synced: {new Date().toLocaleTimeString()}
                </div>
            </div>

            {/* Top Stats Row - Refined for Regulatory Focus */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                <StatCard
                    label="Active Regulations"
                    value={stats?.complianceApplicable || 0}
                    subtext="Applicable frameworks"
                    icon={Scale}
                    color="bg-indigo-600"
                />
                <StatCard
                    label="Critical Obligations"
                    value={profile.criticality?.Critical || 0}
                    subtext="High-priority requirements"
                    icon={AlertTriangle}
                    color="bg-red-500"
                />
                <StatCard
                    label="Context Items"
                    value={stats?.contextCount || 0}
                    subtext="Company context points"
                    icon={Globe}
                    color="bg-blue-500"
                />
                <StatCard
                    label="Rules Defined"
                    value={stats?.goals?.rules || 0}
                    subtext="Technical & Process rules"
                    icon={FileText}
                    color="bg-emerald-500"
                />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                {/* Process Model Diagram */}
                <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex flex-col">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center justify-between">
                        <div className="flex items-center">
                            <Scale className="h-5 w-5 mr-2 text-indigo-600" /> Process Risk-Based Model
                        </div>
                        <button
                            onClick={() => setShowLightbox(true)}
                            className="text-xs flex items-center text-indigo-600 hover:text-indigo-800 bg-indigo-50 px-2 py-1 rounded"
                        >
                            <ZoomIn className="h-3 w-3 mr-1" /> Zoom
                        </button>
                    </h3>
                    <div className="flex justify-center overflow-hidden flex-grow relative group cursor-pointer" onClick={() => setShowLightbox(true)}>
                        <img
                            src={diagramUrl}
                            alt="Process Risk-Based Model Diagram"
                            className="max-w-full max-h-[500px] rounded shadow-sm border border-gray-100 p-2 object-contain hover:shadow-md transition-shadow"
                        />
                        <div className="absolute inset-0 bg-black/5 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <div className="bg-white/90 p-2 rounded-full shadow-lg text-gray-700">
                                <ZoomIn className="h-6 w-6" />
                            </div>
                        </div>
                    </div>
                </div>

                {/* Lightbox Modal */}
                {showLightbox && (
                    <div className="fixed inset-0 z-50 bg-black/80 flex items-center justify-center p-8 backdrop-blur-sm" onClick={() => setShowLightbox(false)}>
                        <button
                            className="absolute top-4 right-4 bg-white/10 text-white p-2 rounded-full hover:bg-white/20 transition-colors"
                            onClick={() => setShowLightbox(false)}
                        >
                            <X className="h-8 w-8" />
                        </button>
                        <div className="bg-white p-4 rounded-xl max-w-full max-h-full overflow-auto shadow-2xl" onClick={e => e.stopPropagation()}>
                            <img
                                src={diagramUrl}
                                alt="Process Risk-Based Model Diagram Full"
                                className="max-w-none transform scale-100" // Could add pan/zoom lib if needed, for now native scroll
                            />
                        </div>
                    </div>
                )}

                {/* Workflow Status */}
                <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                        <Layers className="h-5 w-5 mr-2 text-indigo-600" /> Methodology Progress
                    </h3>
                    <div className="space-y-4">
                        {/* Phase 1 */}
                        <div className={`flex items-center justify-between p-4 rounded-lg border ${progress?.phase1 ? 'border-green-200 bg-green-50' : 'border-gray-200'}`}>
                            <div className="flex items-center">
                                <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 ${progress?.phase1 ? 'bg-green-200 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                                    1
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900">Context Establishment</h4>
                                    <p className="text-xs text-gray-500">Company & Compliance</p>
                                </div>
                            </div>
                            <Link to="/phase1" className={`text-sm font-medium ${progress?.phase1 ? 'text-green-700' : 'text-blue-600 hover:underline'}`}>
                                {progress?.phase1 ? "Review" : "Start"}
                            </Link>
                        </div>

                        {/* Phase 2 */}
                        <div className={`flex items-center justify-between p-4 rounded-lg border ${progress?.phase2 ? 'border-green-200 bg-green-50' : 'border-gray-200'} ${!progress?.phase1 ? 'opacity-50' : ''}`}>
                            <div className="flex items-center">
                                <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 ${progress?.phase2 ? 'bg-green-200 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                                    2
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900">Goal Definition</h4>
                                    <p className="text-xs text-gray-500">Privacy, Security, Rules</p>
                                </div>
                            </div>
                            {progress?.phase1 ? (
                                <Link to="/phase2" className={`text-sm font-medium ${progress?.phase2 ? 'text-green-700' : 'text-blue-600 hover:underline'}`}>
                                    {progress?.phase2 ? "Review" : "Start"}
                                </Link>
                            ) : <Lock className="h-4 w-4 text-gray-400" />}
                        </div>

                        {/* Phase 3 */}
                        <div className={`flex items-center justify-between p-4 rounded-lg border ${progress?.phase3 ? 'border-green-200 bg-green-50' : 'border-gray-200'} ${!progress?.phase2 ? 'opacity-50' : ''}`}>
                            <div className="flex items-center">
                                <div className={`h-8 w-8 rounded-full flex items-center justify-center mr-3 ${progress?.phase3 ? 'bg-green-200 text-green-700' : 'bg-gray-100 text-gray-400'}`}>
                                    3
                                </div>
                                <div>
                                    <h4 className="font-semibold text-gray-900">Risk Process</h4>
                                    <p className="text-xs text-gray-500">Iterative Analysis</p>
                                </div>
                            </div>
                            {progress?.phase2 ? (
                                <Link to="/phase3" className={`text-sm font-medium ${progress?.phase3 ? 'text-green-700' : 'text-blue-600 hover:underline'}`}>
                                    Start
                                </Link>
                            ) : <Lock className="h-4 w-4 text-gray-400" />}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Home;
