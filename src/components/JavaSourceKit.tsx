import { useState } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  FileCode2,
  FolderOpen,
  Terminal,
} from 'lucide-react';
import {
  JAVA_PROJECT_FILES,
  ProjectFile,
  VIVA_QA,
  VSCODE_STEPS,
} from '../data/javaProjectFiles';

type KitSection = 'files' | 'setup' | 'viva';

export default function JavaSourceKit() {
  const [section, setSection] = useState<KitSection>('files');
  const [selectedPath, setSelectedPath] = useState<string>(
    JAVA_PROJECT_FILES[0].path
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const selectedFile: ProjectFile =
    JAVA_PROJECT_FILES.find((f) => f.path === selectedPath) ??
    JAVA_PROJECT_FILES[0];

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1800);
    } catch {
      // Clipboard blocked silently
    }
  };

  const handleDownloadFile = (file: ProjectFile) => {
    const blob = new Blob([file.content], { type: 'text/plain;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = file.fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-8 space-y-6 animate-atm-in">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <p className="text-xs font-medium text-blue-700">
            College Mini-Project Kit · Java 17+ · Spring Boot · JPA · BCrypt · MySQL
          </p>
          <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight text-slate-900 mt-1">
            Java Backend Source &amp; VS Code Guide
          </h1>
          <p className="text-sm text-slate-600 mt-1.5 max-w-2xl">
            Complete JDBC and Spring Boot backend files, BCrypt PIN encryption,
            MySQL schema for registration, standalone HTML registration form, and
            step-by-step VS Code setup instructions.
          </p>
        </div>

        {/* Segmented Tabs */}
        <div
          role="tablist"
          aria-label="Project kit sections"
          className="inline-flex items-center gap-1 p-1 rounded-lg bg-slate-200/75 self-start shrink-0"
        >
          {(
            [
              { id: 'files', label: 'Source & SQL' },
              { id: 'setup', label: 'VS Code Setup' },
              { id: 'viva', label: 'Architecture & Viva' },
            ] as { id: KitSection; label: string }[]
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={section === tab.id}
              onClick={() => setSection(tab.id)}
              className={`rounded-md px-3.5 py-1.5 text-xs font-medium transition-colors whitespace-nowrap ${
                section === tab.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* SECTION 1: Source Code & SQL Explorer */}
      {section === 'files' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* File Tree */}
          <aside className="lg:col-span-4 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex items-center gap-2 border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold text-slate-700">
              <FolderOpen className="h-4 w-4 text-slate-500" />
              atm-simulation-java/
            </div>
            <ul className="divide-y divide-slate-100 max-h-[560px] overflow-y-auto">
              {JAVA_PROJECT_FILES.map((file) => {
                const active = file.path === selectedFile.path;
                return (
                  <li key={file.path}>
                    <button
                      type="button"
                      onClick={() => setSelectedPath(file.path)}
                      className={`w-full px-4 py-3 text-left transition-colors ${
                        active ? 'bg-blue-50/80' : 'hover:bg-slate-50'
                      }`}
                    >
                      <div className="flex items-center gap-2">
                        {file.category === 'Database' ? (
                          <Database className="h-4 w-4 text-emerald-700 shrink-0" />
                        ) : (
                          <FileCode2
                            className={`h-4 w-4 shrink-0 ${
                              active ? 'text-blue-700' : 'text-slate-400'
                            }`}
                          />
                        )}
                        <span
                          className={`font-mono text-xs font-medium truncate ${
                            active ? 'text-blue-800' : 'text-slate-900'
                          }`}
                        >
                          {file.fileName}
                        </span>
                      </div>
                      <p className="mt-1 pl-6 text-[11px] text-slate-500 truncate">
                        {file.category} · {file.path}
                      </p>
                    </button>
                  </li>
                );
              })}
            </ul>
          </aside>

          {/* Code Viewer */}
          <div className="lg:col-span-8 rounded-2xl border border-slate-200 bg-white overflow-hidden">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 bg-slate-50 px-5 py-3.5">
              <div className="min-w-0">
                <p className="font-mono text-sm font-semibold text-slate-900 truncate">
                  {selectedFile.path}
                </p>
                <p className="text-xs text-slate-600 mt-0.5">
                  {selectedFile.summary}
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(selectedFile.path, selectedFile.content)
                  }
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-800 hover:bg-slate-100 transition-colors whitespace-nowrap"
                >
                  {copiedId === selectedFile.path ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-700" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Copy
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => handleDownloadFile(selectedFile)}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-800 transition-colors whitespace-nowrap"
                >
                  <Download className="h-3.5 w-3.5" />
                  Download
                </button>
              </div>
            </div>

            <div className="bg-slate-950 text-slate-100 overflow-x-auto max-h-[540px]">
              <pre className="p-5 font-mono text-xs leading-relaxed">
                <code>{selectedFile.content}</code>
              </pre>
            </div>
          </div>
        </div>
      )}

      {/* SECTION 2: Step-by-Step VS Code Setup */}
      {section === 'setup' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {VSCODE_STEPS.map((item) => (
            <div
              key={item.step}
              className="rounded-2xl border border-slate-200 bg-white p-6 flex flex-col justify-between gap-4"
            >
              <div>
                <h2 className="text-base font-semibold text-slate-900">
                  {item.step}
                </h2>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {item.description}
                </p>
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg bg-slate-950 px-4 py-3 text-slate-100">
                <div className="flex items-center gap-2 min-w-0">
                  <Terminal className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <code className="font-mono text-xs truncate">
                    {item.command}
                  </code>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopy(item.step, item.command)}
                  aria-label="Copy command"
                  className="text-slate-400 hover:text-white shrink-0"
                >
                  {copiedId === item.step ? (
                    <Check className="h-3.5 w-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* SECTION 3: Architecture Flow & Viva Q&A */}
      {section === 'viva' && (
        <div className="space-y-6">
          <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
            <h2 className="text-lg font-semibold text-slate-900 mb-2">
              Layered Architecture Flow
            </h2>
            <p className="text-sm text-slate-600 mb-6">
              This interactive browser simulation mirrors the exact layered Java
              backend provided in the Source &amp; SQL tab.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[
                {
                  layer: '1. Presentation Layer',
                  files: 'Web UI / ATMApplication.java',
                  role: 'Collects card number, PIN, and transaction inputs and displays receipts.',
                },
                {
                  layer: '2. Service Layer',
                  files: 'ATMService.java',
                  role: 'Validates amounts, daily limits, PIN lockouts, and manages transactions.',
                },
                {
                  layer: '3. Data Access (DAO)',
                  files: 'AccountDAO · TransactionDAO',
                  role: 'Executes parameterized PreparedStatement queries safely via JDBC.',
                },
                {
                  layer: '4. Database Layer',
                  files: 'MySQL (atm_simulation_db)',
                  role: 'Stores accounts, PINs, balances, and transaction history persistently.',
                },
              ].map((item) => (
                <div
                  key={item.layer}
                  className="rounded-xl border border-slate-200 bg-slate-50 p-4"
                >
                  <p className="text-sm font-semibold text-slate-900">
                    {item.layer}
                  </p>
                  <p className="font-mono text-[11px] text-blue-700 mt-1">
                    {item.files}
                  </p>
                  <p className="text-xs text-slate-600 mt-2 leading-relaxed">
                    {item.role}
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-200">
            <div className="px-6 py-4">
              <h2 className="text-lg font-semibold text-slate-900">
                Common College Viva Questions &amp; Answers
              </h2>
            </div>
            {VIVA_QA.map((item) => (
              <div key={item.question} className="px-6 py-5">
                <h3 className="text-sm font-semibold text-slate-900">
                  {item.question}
                </h3>
                <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                  {item.answer}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
