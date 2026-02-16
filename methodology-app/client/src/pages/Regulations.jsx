import { useState } from 'react';
import { BookOpen, Shield, Globe, Lock, Cpu, CreditCard, Scale, ExternalLink } from 'lucide-react';

const Regulations = () => {
    const [activeTab, setActiveTab] = useState('GDPR');

    const regulations = {
        GDPR: {
            title: "General Data Protection Regulation (GDPR)",
            url: "https://gdpr-info.eu/",
            icon: Globe,
            color: "text-blue-600",
            bg: "bg-blue-50",
            borderColor: "border-blue-200",
            description: "The toughest privacy and security law in the world. It imposes obligations onto organizations anywhere, so long as they target or collect data related to people in the EU.",
            keyArticles: [
                {
                    id: "Art. 5",
                    title: "Principles relating to processing of personal data",
                    content: `1. Personal data shall be:
(a) processed lawfully, fairly and in a transparent manner in relation to the data subject ('lawfulness, fairness and transparency');
(b) collected for specified, explicit and legitimate purposes and not further processed in a manner that is incompatible with those purposes... ('purpose limitation');
(c) adequate, relevant and limited to what is necessary in relation to the purposes for which they are processed ('data minimisation');
(d) accurate and, where necessary, kept up to date... ('accuracy');
(e) kept in a form which permits identification of data subjects for no longer than is necessary... ('storage limitation');
(f) processed in a manner that ensures appropriate security of the personal data, including protection against unauthorised or unlawful processing and against accidental loss, destruction or damage... ('integrity and confidentiality').
2. The controller shall be responsible for, and be able to demonstrate compliance with, paragraph 1 ('accountability').`
                },
                {
                    id: "Art. 6",
                    title: "Lawfulness of processing",
                    content: `1. Processing shall be lawful only if and to the extent that at least one of the following applies:
(a) the data subject has given consent to the processing of his or her personal data for one or more specific purposes;
(b) processing is necessary for the performance of a contract to which the data subject is party...;
(c) processing is necessary for compliance with a legal obligation to which the controller is subject;
(d) processing is necessary in order to protect the vital interests of the data subject or of another natural person;
(e) processing is necessary for the performance of a task carried out in the public interest...;
(f) processing is necessary for the purposes of the legitimate interests pursued by the controller or by a third party...`
                },
                {
                    id: "Art. 25",
                    title: "Data protection by design and by default",
                    content: `1. Taking into account the state of the art, the cost of implementation and the nature, scope, context and purposes of processing as well as the risks... the controller shall, both at the time of the determination of the means for processing and at the time of the processing itself, implement appropriate technical and organisational measures, such as pseudonymisation, which are designed to implement data-protection principles...
2. The controller shall implement appropriate technical and organisational measures for ensuring that, by default, only personal data which are necessary for each specific purpose of the processing are processed.`
                },
                {
                    id: "Art. 32",
                    title: "Security of processing",
                    content: `1. Taking into account the state of the art, the costs of implementation and the nature, scope, context and purposes of processing as well as the risk of varying likelihood and severity for the rights and freedoms of natural persons, the controller and the processor shall implement appropriate technical and organisational measures to ensure a level of security appropriate to the risk, including inter alia as appropriate:
(a) the pseudonymisation and encryption of personal data;
(b) the ability to ensure the ongoing confidentiality, integrity, availability and resilience of processing systems and services;
(c) the ability to restore the availability and access to personal data in a timely manner in the event of a physical or technical incident;
(d) a process for regularly testing, assessing and evaluating the effectiveness of technical and organisational measures for ensuring the security of the processing.`
                },
                {
                    id: "Art. 33",
                    title: "Notification of a personal data breach to the supervisory authority",
                    content: `1. In the case of a personal data breach, the controller shall without undue delay and, where feasible, not later than 72 hours after having become aware of it, notify the personal data breach to the supervisory authority competent in accordance with Article 55, unless the personal data breach is unlikely to result in a risk to the rights and freedoms of natural persons.
2. The processor shall notify the controller without undue delay after becoming aware of a personal data breach.`
                }
            ]
        },
        DORA: {
            title: "Digital Operational Resilience Act (DORA)",
            url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32022R2554",
            icon: Shield,
            color: "text-indigo-600",
            bg: "bg-indigo-50",
            borderColor: "border-indigo-200",
            description: "A solid ICT risk management framework for the EU financial sector, ensuring financial entities can withstand, respond to, and recover from all types of ICT-related disruptions and threats.",
            keyArticles: [
                {
                    id: "Art. 5",
                    title: "Governance and Organisation",
                    content: `1. Financial entities shall have in place an internal governance and control framework that ensures an effective and prudent management of ICT risk...
2. The management body of the financial entity shall define, approve, oversee and be accountable for the implementation of all arrangements related to the ICT risk management framework...
3. Members of the management body of the financial entity shall actively keep up to date with sufficient knowledge and skills to understand and assess ICT risk and its impact on the operations of the financial entity...`
                },
                {
                    id: "Art. 6",
                    title: "ICT Risk Management Framework",
                    content: `1. Financial entities shall have a sound, comprehensive and well-documented ICT risk management framework as part of their overall risk management system, which enables them to address ICT risk quickly, efficiently and comprehensively...
2. The ICT risk management framework shall include at least:
(a) strategies, policies, procedures, ICT protocols and tools that are necessary to preserve the security of the ICT assets...
(b) a classification and definition of criticality of ICT assets and systems...`
                },
                {
                    id: "Art. 9",
                    title: "Protection and Prevention",
                    content: `1. For the purposes of adequately protecting ICT systems and with a view to organising response measures, financial entities shall continuously monitor and control the security and functioning of ICT systems and tools and shall minimise the impact of ICT risk on ICT systems through the deployment of appropriate ICT security tools, policies and procedures.
2. Financial entities shall design, procure and implement ICT security policies, procedures, protocols and tools that aim to ensure the resilience, continuity and availability of ICT systems...`
                },
                {
                    id: "Art. 18",
                    title: "Classification of ICT-related incidents",
                    content: `1. Financial entities shall classify ICT-related incidents and shall determine their impact based on the following criteria:
(a) the number and/or relevance of clients or financial counterparts affected...;
(b) the duration of the ICT-related incident...;
(c) the geographical spread...;
(d) the data losses that the ICT-related incident entails...;
(e) the criticality of the services affected...;
(f) the economic impact...`
                },
                {
                    id: "Art. 28",
                    title: "General Principles (ICT Third-Party Risk)",
                    content: `1. Financial entities shall manage ICT third-party risk as an integral component of their ICT risk within their ICT risk management framework...
3. Financial entities shall maintain and update at entity level, and at sub-consolidated and consolidated levels, a register of information in relation to all contractual arrangements on the use of ICT services provided by ICT third-party service providers.`
                }
            ]
        },
        NIS2: {
            title: "NIS 2 Directive",
            url: "https://eur-lex.europa.eu/legal-content/EN/TXT/?uri=CELEX%3A32022L2555",
            icon: Lock,
            color: "text-purple-600",
            bg: "bg-purple-50",
            borderColor: "border-purple-200",
            description: "Expands the scope of verify cybersecurity obligations to 'Essential' and 'Important' entities in critical sectors.",
            keyArticles: [
                {
                    id: "Art. 20",
                    title: "Governance",
                    content: `1. Member States shall ensure that the management bodies of essential and important entities approve the cybersecurity risk-management measures taken by those entities... oversee its implementation and can be held liable for infringements...
2. Member States shall ensure that the members of the management bodies of essential and important entities act, and follow training, and shall encourage essential and important entities to offer similar training to their employees on a regular basis...`
                },
                {
                    id: "Art. 21",
                    title: "Cybersecurity Risk-Management Measures",
                    content: `1. Member States shall ensure that essential and important entities take appropriate and proportionate technical, operational and organisational measures to manage the risks posed to the security of network and information systems...
2. The measures referred to in paragraph 1 shall be based on an all-hazards approach that aims to protect network and information systems and the physical environment of those systems from incidents, and shall include at least the following:
(a) policies on risk analysis and information system security;
(b) incident handling;
(c) business continuity, such as backup management and disaster recovery, and crisis management;
(d) supply chain security, including security-related aspects concerning the relationships between each entity and its direct suppliers or service providers;
(e) security in network and information systems acquisition, development and maintenance, including vulnerability handling and disclosure;
(f) policies and procedures to assess the effectiveness of cybersecurity risk-management measures;
(g) basic cyber hygiene practices and cybersecurity training;
(h) policies and procedures regarding the use of cryptography and, where appropriate, encryption;
(i) human resources security, access control policies and asset management;
(j) the use of multi-factor authentication or continuous authentication solutions...`
                },
                {
                    id: "Art. 23",
                    title: "Reporting Obligations",
                    content: `1. Each Member State shall ensure that essential and important entities notify, without undue delay, the CSIRT or, where applicable, the competent authority... of any incident that has a significant impact on the provision of their services...
(a) an early warning, without undue delay and in any event within 24 hours...
(b) an incident notification, without undue delay and in any event within 72 hours...
(c) a final report not later than one month after the submission of the incident notification...`
                }
            ]
        },
        AI_Act: {
            title: "EU AI Act",
            url: "https://artificialintelligenceact.eu/",
            icon: Cpu,
            color: "text-emerald-600",
            bg: "bg-emerald-50",
            borderColor: "border-emerald-200",
            description: "Risk-based regulation for AI systems: Unacceptable (Banned), High-Risk (Strict obligations), Limited Risk (Transparency), and Minimal Risk.",
            keyArticles: [
                {
                    id: "Art. 5",
                    title: "Prohibited AI Practices",
                    content: `1. The following artificial intelligence practices shall be prohibited:
(a) the placing on the market, putting into service or use of an AI system that deploys subliminal techniques beyond a person’s consciousness...;
(b) the placing on the market... of an AI system that exploits any of the vulnerabilities of a specific group of persons due to their age, physical or mental disability...;
(c) the placing on the market... of AI systems within by public authorities... for the evaluation or classification of the trustworthiness of natural persons... ('social scoring');
(d) the use of 'real-time' remote biometric identification systems in publicly accessible spaces for the purpose of law enforcement, unless and in as far as such use is strictly necessary...`
                },
                {
                    id: "Art. 9",
                    title: "Risk Management System",
                    content: `1. A risk management system shall be established, implemented, documented and maintained in relation to high-risk AI systems.
2. The risk management system shall consist of a continuous iterative process run throughout the entire lifecycle of a high-risk AI system, requiring regular systematic updating. It shall comprise the following steps:
(a) identification and analysis of the known and foreseeable risks associated with each high-risk AI system;
(b) estimation and evaluation of the risks that may emerge when the high-risk AI system is used in accordance with its intended purpose and under conditions of reasonably foreseeable misuse;
(c) evaluation of other possibly arising risks based on the analysis of data gathered from the post-market monitoring system...
(d) adoption of appropriate and targeted risk management measures...`
                },
                {
                    id: "Art. 15",
                    title: "Accuracy, Robustness and Cybersecurity",
                    content: `1. High-risk AI systems shall be designed and developed in such a way that they achieve, in the light of their intended purpose, an appropriate level of accuracy, robustness and cybersecurity, and perform consistently in those respects throughout their lifecycle.
3. High-risk AI systems shall be resilient as regards errors, faults or inconsistencies that may occur within the system or the environment in which the system operates...
4. High-risk AI systems shall be resilient as regards attempts by unauthorised third parties to alter their use or the performance by exploiting the system vulnerabilities.`
                }
            ]
        },
        PCI_DSS: {
            title: "PCI DSS v4.0",
            url: "https://www.pcisecuritystandards.org/document_library/",
            icon: CreditCard,
            color: "text-orange-600",
            bg: "bg-orange-50",
            borderColor: "border-orange-200",
            description: "The global standard for payment card security.",
            keyArticles: [
                {
                    id: "Req. 3",
                    title: "Protect Stored Account Data",
                    content: `3.1 Processes and mechanisms for protecting stored account data are defined and understood.
3.2 Storage of account data is kept to a minimum.
3.3 Sensitive authentication data (SAD) is not stored after authorization.
3.4 Access to displays of full primary account numbers (PAN) is restricted.
3.5 Primary account number (PAN) is secured wherever it is stored (e.g., using strong cryptography, truncation, or hashing).
3.6 Cryptographic keys used to protect cardholder data are secured.
3.7 Where cryptography is used to protect stored account data, key management processes and procedures are defined and implemented.`
                },
                {
                    id: "Req. 4",
                    title: "Protect Cardholder Data with Strong Cryptography",
                    content: `4.1 Processes and mechanisms for protecting cardholder data with strong cryptography during transmission over open, public networks are defined and understood.
4.2 Primary account number (PAN) is protected with strong cryptography during transmission over open, public networks.`
                },
                {
                    id: "Req. 10",
                    title: "Log and Monitor All Access",
                    content: `10.1 Processes and mechanisms for logging and monitoring all access to system components and cardholder data are defined and understood.
10.2 Audit logs are implemented to support the detection of anomalies and suspicious activity, and the forensic analysis of events.
10.3 Audit logs are protected from destruction and unauthorized modifications.
10.4 Audit logs are reviewed to identify anomalies or suspicious activity.`
                },
                {
                    id: "Req. 12",
                    title: "Support Information Security with Policies",
                    content: `12.1 A comprehensive information security policy that governs and provides direction for protection of the entity’s information assets works is defined and understood.
12.3 Risks to the cardholder data environment are formally identified, evaluated, and managed.
12.5 PCI DSS scope is documented and validated.
12.6 Security awareness education is an ongoing activity.
12.10 Suspected and confirmed security incidents that could impact the cardholder data environment are responded to immediately.`
                }
            ]
        },
        CRA: {
            title: "Cyber Resilience Act (CRA)",
            url: "https://digital-strategy.ec.europa.eu/en/library/cyber-resilience-act",
            icon: Scale,
            color: "text-cyan-600",
            bg: "bg-cyan-50",
            borderColor: "border-cyan-200",
            description: "EU regulation for 'Products with Digital Elements' (Hardware/Software).",
            keyArticles: [
                {
                    id: "Art. 10",
                    title: "Obligations of Manufacturers",
                    content: `1. Manufacturers shall ensure that the product with digital elements has been designed, developed and produced in accordance with the essential cybersecurity requirements set out in Section 1 of Annex I.
2. In relation to the processes of vulnerability handling, manufacturers shall ensure that the product with digital elements is designed, developed and produced in accordance with the essential cybersecurity requirements set out in Section 2 of Annex I.
...
4. Manufacturers shall perform an assessment of the conformity of the product with digital elements...`
                },
                {
                    id: "Annex I.1",
                    title: "Security Properties (Essential Requirements)",
                    content: `(1) Products with digital elements shall be designed, developed and produced in such a way that they ensure an appropriate level of cybersecurity based on the risks;
(3) ...deliver products without any known exploitable vulnerabilities;
(b) ensure protection of the confidentiality of stored, transmitted or otherwise processed data... usage of relevant, best practice cryptography;
(c) ensure protection of the integrity of stored, transmitted or otherwise processed data...
(g) provide the possibility for users to securely remove... all data...
(h) ensure that the security of new releases/updates...`
                },
                {
                    id: "Art. 11",
                    title: "Reporting Obligations",
                    content: `1. The manufacturer shall notify to ENISA any actively exploited vulnerability contained in the product with digital elements...
(a) an early warning, without undue delay and in any event within 24 hours of becoming aware of the actively exploited vulnerability;
(b) a vulnerability notification, without undue delay and in any event within 72 hours...
2. The manufacturer shall notify to ENISA any incident having an impact on the security of the product with digital elements...`
                }
            ]
        }
    };

    const ActiveIcon = regulations[activeTab].icon;

    return (
        <div className="space-y-6">
            <div className="mb-6">
                <h2 className="text-2xl font-bold text-gray-900 flex items-center">
                    <BookOpen className="h-6 w-6 mr-2 text-indigo-600" />
                    Regulations Library
                </h2>
                <p className="text-gray-500 mt-1">Reference for major compliance frameworks and their key articles.</p>
            </div>

            <div className="flex flex-col lg:flex-row gap-6 h-[calc(100vh-200px)]">
                {/* Sidebar Menu */}
                <div className="w-full lg:w-64 flex-shrink-0 space-y-2 overflow-y-auto">
                    {Object.keys(regulations).map((key) => {
                        const ItemIcon = regulations[key].icon;
                        const isActive = activeTab === key;

                        return (
                            <button
                                key={key}
                                onClick={() => setActiveTab(key)}
                                className={`w-full flex items-center px-4 py-3 rounded-xl transition-all ${isActive
                                        ? `bg-white shadow-md border-l-4 ${regulations[key].color.replace('text', 'border')} text-gray-900 font-bold`
                                        : 'bg-white hover:bg-gray-50 text-gray-600 border border-transparent'
                                    }`}
                            >
                                <ItemIcon className={`h-5 w-5 mr-3 ${isActive ? regulations[key].color : 'text-gray-400'}`} />
                                {key.replace('_', ' ')}
                            </button>
                        );
                    })}
                </div>

                {/* Content Area */}
                <div className="flex-1 bg-white rounded-xl shadow-sm border border-gray-100 p-8 overflow-y-auto">
                    <div className="flex items-start mb-6 border-b border-gray-100 pb-6">
                        <div className={`p-4 rounded-xl ${regulations[activeTab].bg} mr-4`}>
                            <ActiveIcon className={`h-8 w-8 ${regulations[activeTab].color}`} />
                        </div>
                        <div>
                            <h3 className="text-2xl font-bold text-gray-900 mb-2">{regulations[activeTab].title}</h3>
                            <p className="text-gray-600 leading-relaxed">{regulations[activeTab].description}</p>
                        </div>
                    </div>

                    <div>
                        <h4 className="text-sm font-bold text-gray-400 uppercase tracking-wider mb-4 flex items-center">
                            <span className="bg-gray-100 px-2 py-1 rounded">Key Articles & Requirements</span>
                        </h4>

                        <div className="grid gap-4">
                            {regulations[activeTab].keyArticles.map((article, idx) => (
                                <div key={idx} className={`p-5 rounded-lg border border-l-4 hover:shadow-md transition-shadow bg-white ${regulations[activeTab].borderColor.replace('border-', 'border-l-')}`}>
                                    <div className="flex items-center mb-2">
                                        <span className={`text-xs font-bold px-2 py-1 rounded uppercase ${regulations[activeTab].bg} ${regulations[activeTab].color} mr-3 min-w-[60px] text-center`}>
                                            {article.id}
                                        </span>
                                        <h5 className="font-bold text-gray-800 text-sm">{article.title}</h5>
                                    </div>
                                    <pre className="text-gray-600 text-sm leading-relaxed pl-1 whitespace-pre-wrap font-sans">
                                        {article.content}
                                    </pre>
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="mt-8 pt-6 border-t border-gray-100 text-center">
                        <a href={regulations[activeTab].url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center text-sm font-medium text-indigo-600 hover:text-indigo-800">
                            View Full Legal Text <ExternalLink className="h-3 w-3 ml-1" />
                        </a>
                        <p className="text-xs text-gray-400 mt-2">
                            * This is a summarized reference. Always consult official legal texts for compliance.
                        </p>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Regulations;
