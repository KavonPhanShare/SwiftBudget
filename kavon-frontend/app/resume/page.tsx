import React from 'react';
import { 
  Mail, 
  Phone, 
  MapPin, 
  Server, 
  Smartphone,
  Database, 
  Cpu,
  Globe
} from 'lucide-react';

const ResumePage = () => {
  return (
    <div className="min-h-screen bg-slate-50 py-12 px-4 sm:px-6 lg:px-8 font-sans text-slate-900">
      <div className="max-w-5xl mx-auto bg-white shadow-2xl rounded-2xl overflow-hidden border border-slate-200">
        
        {/* HEADER SECTION */}
        <header className="bg-slate-900 text-white p-8 md:p-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <h1 className="text-4xl md:text-5xl font-bold tracking-tight text-white">Kavon A. Campbell</h1>
              <p className="mt-2 text-xl text-blue-400 font-medium italic">Full Stack Developer | Software Engineer | IT Technician</p>
            </div>
            <div className="space-y-2 text-sm md:text-right">
              <div className="flex items-center md:justify-end gap-2 text-slate-300">
                <MapPin size={16} className="text-blue-400" /> Spanish Town, Jamaica
              </div>
              <div className="flex items-center md:justify-end gap-2 text-slate-300">
                <Phone size={16} className="text-blue-400" /> (876) 374-0515
              </div>
              <div className="flex items-center md:justify-end gap-2 text-slate-300">
                <Mail size={16} className="text-blue-400" /> kavonxcampbell@gmail.com
              </div>
            </div>
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-3">
          
          {/* LEFT COLUMN - SIDEBAR */}
          <aside className="bg-slate-100 p-8 border-r border-slate-200">
            {/* SUMMARY */}
            <section className="mb-10 text-slate-700">
              <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-4">Professional Summary</h2>
              <p className="text-sm leading-relaxed">
                Software Engineer and IT Technician with 5+ years of experience. Expert in <strong>legacy system migration</strong>, 
                high-performance <strong>FastAPI</strong> backends, and <strong>Android</strong> development. Proven track record of 
                digitizing large-scale logistics operations and automating complex ETL pipelines.
              </p>
            </section>

            {/* EDUCATION - MOVED ABOVE CORE COMPETENCIES */}
            <section className="mb-10 text-slate-700">
              <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-4">Education</h2>
              <div className="space-y-4">
                <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-sm text-slate-900">BSc in IT</h3>
                  <p className="text-xs text-slate-500 italic">University of the West Indies</p>
                  <p className="text-[10px] text-blue-600 font-bold mt-1 uppercase">Graduated Nov 2022</p>
                </div>
                <div className="p-3 bg-white rounded-lg border border-slate-200 shadow-sm">
                  <h3 className="font-bold text-sm text-slate-900">ASc in Natural Sciences</h3>
                  <p className="text-xs text-slate-500 italic">St. Jago High School</p>
                  <p className="text-[10px] text-blue-600 font-bold mt-1 uppercase">Completed Dec 2013</p>
                </div>
              </div>
            </section>

            {/* CORE COMPETENCIES */}
            <section className="mb-10 text-slate-700">
              <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-4">Core Competencies</h2>
              <div className="flex flex-wrap gap-2">
                {['Python', 'C#', 'FastAPI', 'Azure', 'Docker', 'PostgreSQL', 'Android SDK', 'Network Infra', 'PC Assembly'].map((skill) => (
                  <span key={skill} className="px-2 py-1 bg-white border border-slate-300 rounded text-[11px] font-bold text-slate-600">
                    {skill}
                  </span>
                ))}
              </div>
            </section>

            {/* STACK BREAKDOWN */}
            <section className="text-slate-700">
              <h2 className="text-xs font-bold uppercase tracking-widest text-blue-600 mb-4">Stack Breakdown</h2>
              <div className="space-y-4">
                <SkillGroup icon={<Server size={14} />} title="Backend" items="FastAPI, Flask, Node.js" />
                <SkillGroup icon={<Smartphone size={14} />} title="Mobile" items="Android (Kotlin), Retrofit, SQLite" />
                <SkillGroup icon={<Database size={14} />} title="Databases" items="MSSQL, Postgres, Snowflake" />
                <SkillGroup icon={<Cpu size={14} />} title="Hardware" items="Raspberry Pi, Arduino, PC Assembly" />
                <SkillGroup icon={<Globe size={14} />} title="Web Tech" items="REST APIs, ETL, Hybrid UIs" />
              </div>
            </section>
          </aside>

          {/* RIGHT COLUMN - EXPERIENCE */}
          <main className="lg:col-span-2 p-8 md:p-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-8 border-b-2 border-blue-500 inline-block">Professional Experience</h2>

            <div className="space-y-12">
              <ExperienceItem 
                title="Software Engineer"
                company="Defero Ltd"
                period="February 2024 – Present"
                highlights={[
                  "Digitized 300,000+ paper records for Kingston Wharves Limited into a searchable SQL database, preventing insurance payout liabilities.",
                  "Modernized a legacy C++ billing system by migrating logic to C# and eventually to a maintenance-friendly Python application.",
                  "Developed the MVI logistics platform using Flask to automate vehicle inspections and interchange reporting.",
                  "Integrated VoIP.ms API into Python applications to facilitate real-time data reporting and decommissioned outdated VM infrastructure."
                ]}
              />

              <ExperienceItem 
                title="Full Stack Developer"
                company="Phantomshare LLC"
                period="January 2021 – August 2023"
                highlights={[
                  "Built an ASP.NET and Python-based ETL utility to migrate data across MSSQL, Snowflake, and MongoDB via secure SSH on Azure VMs.",
                  "Led a 3D application development project using Unity and C#, optimizing memory management for real-time performance.",
                  "Automated cross-platform data synchronization for high-volume enterprise migration tasks."
                ]}
              />

              <ExperienceItem 
                title="Node.js Developer / DBA"
                company="Paperless"
                period="March 2020 – April 2020"
                highlights={[
                  "Connected Node.js web apps to external Odoo PostgreSQL databases for centralized user authentication.",
                  "Executed schema migrations (Odoo 13 to 14) with zero downtime and 100% data consistency."
                ]}
              />

              <ExperienceItem 
                title="Systems Administrator"
                company="Industrial & Technical Supplies LTD"
                period="Aug 2019 – Sept 2019"
                highlights={[
                  "Managed Windows Server Active Directory and performed hardware upgrades for mission-critical workstations.",
                  "Engineered physical network solutions including CAT5/6 termination and patch panel installation."
                ]}
              />
            </div>

            {/* FEATURED PROJECTS SECTION */}
            <section className="mt-12 pt-8 border-t border-slate-100">
              <h2 className="text-xl font-bold text-slate-900 mb-6">Key Engineering Projects</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <ProjectCard 
                  title="Price Compare Pro" 
                  tech="Kotlin, FastAPI, SQLite"
                  desc="High-performance Android app with sub-second SKU search latency and local caching." 
                />
                <ProjectCard 
                  title="Vanguard SSH" 
                  tech="Electron, Node.js"
                  desc="Cross-platform SSH client designed as a free, lightweight alternative to Termius." 
                />
              </div>
            </section>
            
            {/* HARDWARE & VOLUNTEER */}
            <section className="mt-12 pt-8 border-t border-slate-100 flex flex-col md:flex-row justify-between gap-6">
              <div>
                <h3 className="text-sm font-black uppercase text-slate-400 mb-2">Systems & Audio</h3>
                <p className="text-xs text-slate-600 font-bold leading-relaxed">
                  Audio Engineer & Live Streaming Technician <br/>
                  <span className="text-blue-600 italic font-medium">Hampton Green Gospel Chapel (2004–Present)</span>
                </p>
              </div>
              <div className="md:text-right">
                <h3 className="text-sm font-black uppercase text-slate-400 mb-2">Technical Philosophy</h3>
                <p className="text-xs text-slate-600 font-bold italic">
                  "Migrating legacy debt into modern, scalable assets."
                </p>
              </div>
            </section>
          </main>
        </div>
      </div>
    </div>
  );
};

// HELPERS
const SkillGroup = ({ icon, title, items }: { icon: React.ReactNode, title: string, items: string }) => (
  <div className="group">
    <div className="flex items-center gap-2 text-slate-900 font-bold text-xs uppercase tracking-tight">
      <span className="text-blue-500">{icon}</span> {title}
    </div>
    <p className="text-[11px] text-slate-500 mt-1 pl-6 leading-tight font-medium">{items}</p>
  </div>
);

const ExperienceItem = ({ title, company, period, highlights }: { title: string, company: string, period: string, highlights: string[] }) => (
  <div className="relative pl-8 before:content-[''] before:absolute before:left-0 before:top-2 before:bottom-0 before:w-0.5 before:bg-slate-200">
    <div className="absolute left-[-4px] top-2 w-2.5 h-2.5 rounded-full bg-blue-500 border-2 border-white" />
    <div className="flex flex-col md:flex-row md:justify-between md:items-baseline mb-1">
      <h3 className="text-xl font-bold text-slate-900">{title}</h3>
      <span className="text-[10px] font-bold text-blue-600 bg-blue-50 px-2 py-1 rounded-full">{period}</span>
    </div>
    <p className="text-sm text-slate-500 font-bold mb-4 uppercase tracking-wide">{company}</p>
    <ul className="space-y-2">
      {highlights.map((point, idx) => (
        <li key={idx} className="text-slate-600 text-sm leading-relaxed flex gap-2">
          <span className="text-blue-500 font-bold shrink-0">›</span>
          {point}
        </li>
      ))}
    </ul>
  </div>
);

const ProjectCard = ({ title, tech, desc }: { title: string, tech: string, desc: string }) => (
  <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl hover:border-blue-400 transition-colors">
    <h4 className="font-bold text-slate-900 text-sm">{title}</h4>
    <p className="text-[10px] text-blue-600 font-bold mb-2">{tech}</p>
    <p className="text-xs text-slate-600 leading-snug">{desc}</p>
  </div>
);

export default ResumePage;