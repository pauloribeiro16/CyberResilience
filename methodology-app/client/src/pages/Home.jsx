import { useState, useEffect } from 'react';
import axios from 'axios';
import { ArrowRight, Shield, Globe, Users, Lock, FileText, CheckCircle, AlertTriangle, Layers, BarChart3, Database, Scale } from 'lucide-react';
import { Link } from 'react-router-dom';
import ReactMarkdown from 'react-markdown';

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

    useEffect(() => {
        axios.get('http://localhost:3001/api/case-data')
            .then(res => {
                if (res.data.success) setData(res.data.data);
            })
            .catch(err => console.error(err))
            .finally(() => setLoading(false));
    }, []);

    const { progress, stats } = data;
    const profile = stats?.regulatoryProfile || { applicable: [], criticality: {} };

    if (loading) return <div className="p-8 text-center text-gray-500">Loading Dashboard...</div>;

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
                {/* Visual Regulatory Profile */}
                <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
                    <h3 className="text-lg font-bold text-gray-900 mb-6 flex items-center">
                        <Scale className="h-5 w-5 mr-2 text-indigo-600" /> Regulatory Profile
                    </h3>

                    {profile.applicable.length > 0 ? (
                        <div className="space-y-6">
                            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                                {profile.applicable.slice(0, 8).map((reg, idx) => (
                                    <div key={idx} className="bg-indigo-50 text-indigo-700 px-3 py-2 rounded-lg text-sm font-semibold text-center border border-indigo-100 truncate flex items-center justify-center">
                                        <span className="truncate"><ReactMarkdown allowedElements={['p', 'strong', 'em', 'span']} unwrapDisallowed={true}>{reg}</ReactMarkdown></span>
                                    </div>
                                ))}
                                {profile.applicable.length > 8 && (
                                    <div className="bg-gray-50 text-gray-500 px-3 py-2 rounded-lg text-sm text-center border border-gray-100">
                                        +{profile.applicable.length - 8} more
                                    </div>
                                )}
                            </div>

                            <div className="bg-white border rounded-xl p-4">
                                <h4 className="text-xs font-bold text-gray-400 uppercase tracking-wider mb-4">Severity Breakdown</h4>
                                <div className="space-y-4">
                                    {/* Critical Bar */}
                                    <div>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="font-medium text-red-600">Critical</span>
                                            <span className="text-gray-500">{profile.criticality?.Critical || 0}</span>
                                        </div>
                                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-red-500 rounded-full" style={{ width: `${Math.min(100, (profile.criticality?.Critical || 0) * 10)}%` }}></div>
                                        </div>
                                    </div>
                                    {/* High Bar */}
                                    <div>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="font-medium text-orange-600">High</span>
                                            <span className="text-gray-500">{profile.criticality?.High || 0}</span>
                                        </div>
                                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-orange-500 rounded-full" style={{ width: `${Math.min(100, (profile.criticality?.High || 0) * 10)}%` }}></div>
                                        </div>
                                    </div>
                                    {/* Medium Bar */}
                                    <div>
                                        <div className="flex justify-between text-sm mb-1">
                                            <span className="font-medium text-yellow-600">Medium</span>
                                            <span className="text-gray-500">{profile.criticality?.Medium || 0}</span>
                                        </div>
                                        <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                                            <div className="h-full bg-yellow-400 rounded-full" style={{ width: `${Math.min(100, (profile.criticality?.Medium || 0) * 10)}%` }}></div>
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className="text-center py-10 text-gray-400">
                            No applicable regulations identified yet. Complete Phase 1.
                        </div>
                    )}
                </div>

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
