import React from 'react';
import { FileText, ShieldAlert, Cpu, Award, ArrowLeft, CheckCircle2 } from 'lucide-react';

interface TermsPageProps {
  onBack?: () => void;
  theme?: string;
}

export const TermsPage: React.FC<TermsPageProps> = ({ onBack, theme = 'dark' }) => {
  const isDark = theme === 'dark';

  return (
    <div className="flex flex-col gap-10 py-10 px-4 sm:px-8 max-w-4xl mx-auto z-10 relative font-sans">
      {/* Header */}
      <div>
        {onBack && (
          <button
            onClick={onBack}
            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold mb-6 transition-all border ${
              isDark
                ? 'bg-slate-900 border-slate-800 text-slate-300 hover:text-white hover:bg-slate-800'
                : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-100 shadow-sm'
            }`}
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Application
          </button>
        )}

        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md text-xs font-mono font-bold border mb-3 bg-indigo-500/10 text-indigo-500 border-indigo-500/30">
          <FileText className="w-3.5 h-3.5 text-indigo-500" />
          SERVICE AGREEMENT & RULES
        </div>

        <h1 className={`text-3xl sm:text-4xl font-extrabold tracking-tight ${
          isDark ? 'text-white' : 'text-slate-900'
        }`}>
          Terms and Conditions
        </h1>
        <p className={`mt-2 text-sm ${isDark ? 'text-slate-400' : 'text-slate-600'}`}>
          Effective Date: October 2026. Please read these terms carefully before utilizing the Vihanga code studio and visualization platform.
        </p>
      </div>

      {/* Main Content Sections */}
      <div className={`space-y-8 rounded-2xl p-6 sm:p-8 border shadow-sm ${
        isDark ? 'bg-slate-900/60 border-slate-800 text-slate-300' : 'bg-white border-slate-200 text-slate-800 shadow-slate-200/50'
      }`}>
        {/* Section 1: Acceptable Use */}
        <section className="space-y-3">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              1. Acceptable Use Policy
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            Vihanga is built as an interactive learning laboratory for computer science students, educators, and software engineers to write code, inspect genuine program execution, and understand data structures visually. You agree to use the service in compliance with all applicable laws and ethical standards.
          </p>
          <div className="space-y-1.5 text-sm">
            <p className="font-semibold text-slate-900 dark:text-slate-200">You strictly agree NOT to:</p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>Attempt to escape, disrupt, or exploit the runtime sandbox environment or container boundaries.</li>
              <li>Execute malicious exploits, rootkits, port scans, or denial-of-service scripts.</li>
              <li>Interfere with or degrade runtime performance for other users.</li>
              <li>Automate excessive rapid requests designed to overwhelm computing resources.</li>
            </ul>
          </div>
        </section>

        {/* Section 2: Code Execution Limitations */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-cyan-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              2. Code Execution Limitations
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            To ensure system security, responsiveness, and fair computational sharing, code execution on Vihanga is subject to automated runtime boundaries:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1 text-xs font-mono">
            <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <span className="text-indigo-500 font-bold block mb-1">EXECUTION TIMEOUT</span>
              <span className="text-slate-600 dark:text-slate-300">5.0 seconds maximum per run to prevent hung processes.</span>
            </div>
            <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <span className="text-cyan-500 font-bold block mb-1">STDOUT BUFFER</span>
              <span className="text-slate-600 dark:text-slate-300">500 KB maximum captured terminal output per session.</span>
            </div>
            <div className={`p-3 rounded-xl border ${isDark ? 'bg-slate-950 border-slate-800' : 'bg-slate-50 border-slate-200'}`}>
              <span className="text-emerald-500 font-bold block mb-1">TRACE RECORDING</span>
              <span className="text-slate-600 dark:text-slate-300">Max 200 step events recorded for 3D timeline fidelity.</span>
            </div>
          </div>
          <p className="text-xs text-slate-500 leading-relaxed pt-1">
            Infinite loops (e.g. <code>while True: pass</code>) or unbounded recursive depth are automatically halted by watchdog timers with exit code 1 to safeguard your browser and environment.
          </p>
        </section>

        {/* Section 3: Intellectual Property */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <Award className="w-4 h-4 text-amber-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              3. Code Ownership and Intellectual Property
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            <strong>You retain 100% ownership</strong> of all source code, algorithms, solutions, and logic that you enter into Vihanga. Vihanga claims no copyright or proprietary interest in your programs.
          </p>
          <p className="text-sm leading-relaxed">
            The platform's user interface, 3D visualization shaders, event engine, and educational documentation are the intellectual property of Vihanga and its open-source contributors under the platform license.
          </p>
        </section>

        {/* Section 4: Account Responsibilities */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-4 h-4 text-indigo-500" />
            <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
              4. User Responsibilities
            </h2>
          </div>
          <p className="text-sm leading-relaxed">
            You are responsible for maintaining the confidentiality of any local authentication sessions and backups of important source code. Because Vihanga does not store your code on remote persistent databases, you should download or copy any code you wish to preserve permanently before clearing your browser storage.
          </p>
        </section>

        {/* Section 5: Disclaimers & Limitations */}
        <section className="space-y-3 pt-4 border-t border-slate-200 dark:border-slate-800">
          <h2 className={`text-lg font-bold ${isDark ? 'text-white' : 'text-slate-900'}`}>
            5. Disclaimer of Warranties and Limitation of Liability
          </h2>
          <p className="text-xs sm:text-sm leading-relaxed text-slate-600 dark:text-slate-400">
            Vihanga is provided on an "as is" and "as available" basis without warranties of any kind, either express or implied. While we strive to deliver precise execution tracing and accurate algorithmic models, Vihanga does not warrant that code execution will be uninterrupted or completely error-free. In no event shall the maintainers be liable for any indirect, incidental, or consequential damages resulting from the use or inability to use the platform.
          </p>
        </section>

        {/* Section 6 */}
        <section className="space-y-2 pt-4 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500">
          <p>
            We reserve the right to modify these terms as platform capabilities expand. Continued use of Vihanga following updates constitutes your acceptance of any revised conditions.
          </p>
        </section>
      </div>
    </div>
  );
};
