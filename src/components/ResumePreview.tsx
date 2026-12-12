import React from 'react';
import { ResumeData, ResumeTemplateConfig, SectionKey } from '../types/resume';
import { renderDiffText, renderFormattedText } from '../utils/richText';

interface ResumePreviewProps {
  resume: ResumeData;
  baseResume?: ResumeData;
  showDiff?: boolean;
  template: ResumeTemplateConfig;
  zoom: number;
}

export const ResumePreview: React.FC<ResumePreviewProps> = ({
  resume,
  baseResume,
  showDiff = false,
  template,
  zoom,
}) => {
  const isDiffActive = Boolean(showDiff && baseResume);
  const paperWidthMm = template.paperSize === 'A4' ? 210 : 215.9;
  const paperHeightMm = template.paperSize === 'A4' ? 297 : 279.4;

  const fontClass =
    template.style === 'modern-sans' ? 'font-resume-sans' : 'font-resume-serif';

  const effectiveFontPt =
    template.style === 'compact-academic'
      ? Math.max(9, template.fontSizePt - 0.5)
      : template.fontSizePt;

  const effectiveLineHeight =
    template.style === 'compact-academic'
      ? Math.max(1.2, template.lineHeight - 0.08)
      : template.lineHeight;

  const linkColor = template.accentLinks ? 'text-[#0066cc]' : 'text-black';

  const renderText = (current: string, base?: string) => {
    if (isDiffActive && base !== undefined && base !== current) {
      return renderDiffText(base, current);
    }
    return renderFormattedText(current);
  };

  const contactItems: React.ReactNode[] = [];
  if (resume.profile.phone.trim()) {
    contactItems.push(
      <a
        key="phone"
        href={`tel:${resume.profile.phone.trim()}`}
        className={`${linkColor} no-underline hover:underline`}
      >
        {resume.profile.phone.trim()}
      </a>
    );
  }
  if (resume.profile.email.trim()) {
    contactItems.push(
      <a
        key="email"
        href={`mailto:${resume.profile.email.trim()}`}
        className={`${linkColor} no-underline hover:underline`}
      >
        {resume.profile.email.trim()}
      </a>
    );
  }
  if (resume.profile.location.trim()) {
    contactItems.push(<span key="loc">{resume.profile.location.trim()}</span>);
  }
  resume.profile.availability.forEach((item, i) => {
    if (item.trim()) {
      contactItems.push(<span key={`avail-${i}`}>{item.trim()}</span>);
    }
  });
  resume.profile.links.forEach((lnk) => {
    if (lnk.label.trim()) {
      contactItems.push(
        lnk.url.trim() ? (
          <a
            key={lnk.id}
            href={lnk.url.trim()}
            target="_blank"
            rel="noreferrer"
            className={`${linkColor} no-underline hover:underline`}
          >
            {lnk.label.trim()}
          </a>
        ) : (
          <span key={lnk.id} className={linkColor}>
            {lnk.label.trim()}
          </span>
        )
      );
    }
  });

  const renderSection = (section: SectionKey) => {
    if (resume.hiddenSections.includes(section)) return null;

    switch (section) {
      case 'summary': {
        if (!resume.summary.trim()) return null;
        return (
          <section key="summary" className="mb-2.5">
            <h2 className="resume-section-header border-b border-black pb-[1px] mb-1 font-bold uppercase tracking-[0.02em] text-[1.02em] text-black">
              SUMMARY
            </h2>
            <p className="text-black text-justify leading-[inherit]">
              {renderText(resume.summary, baseResume?.summary)}
            </p>
          </section>
        );
      }

      case 'experience': {
        if (resume.experience.length === 0) return null;
        return (
          <section key="experience" className="mb-2.5">
            <h2 className="resume-section-header border-b border-black pb-[1px] mb-1.5 font-bold uppercase tracking-[0.02em] text-[1.02em] text-black">
              PROFESSIONAL EXPERIENCE
            </h2>
            <div className="space-y-2">
              {resume.experience.map((exp) => {
                const baseExp = baseResume?.experience.find((b) => b.id === exp.id);
                const titleLine = [exp.role, exp.company, exp.location]
                  .map((s) => s.trim())
                  .filter(Boolean)
                  .join(', ');
                const dateLine = [exp.startDate.trim(), exp.endDate.trim()]
                  .filter(Boolean)
                  .join(' — ');

                return (
                  <div key={exp.id} className="resume-entry">
                    <div className="flex items-baseline justify-between gap-4 font-bold text-black">
                      <span>{titleLine || 'Role, Company'}</span>
                      <span className="shrink-0 tabular-nums">{dateLine}</span>
                    </div>
                    {exp.bullets.some((b) => b.trim()) && (
                      <ul className="mt-0.5 list-disc pl-5 space-y-0.5 text-black">
                        {exp.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={i} className="pl-0.5">
                              {renderText(b, baseExp?.bullets[i])}
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      case 'projects': {
        if (resume.projects.length === 0) return null;
        return (
          <section key="projects" className="mb-2.5">
            <h2 className="resume-section-header border-b border-black pb-[1px] mb-1.5 font-bold uppercase tracking-[0.02em] text-[1.02em] text-black">
              PROJECTS
            </h2>
            <div className="space-y-1.5">
              {resume.projects.map((proj) => {
                const baseProj = baseResume?.projects.find((b) => b.id === proj.id);
                return (
                  <div key={proj.id} className="resume-entry">
                    <div className="font-bold text-black">
                      <span>{proj.title || 'Project Title'}</span>
                      {proj.linkLabel.trim() && (
                        <>
                          <span>, </span>
                          {proj.linkUrl.trim() ? (
                            <a
                              href={proj.linkUrl.trim()}
                              target="_blank"
                              rel="noreferrer"
                              className={`${linkColor} no-underline hover:underline font-bold`}
                            >
                              {proj.linkLabel.trim()}
                            </a>
                          ) : (
                            <span className={`${linkColor} font-bold`}>
                              {proj.linkLabel.trim()}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                    {proj.bullets.some((b) => b.trim()) && (
                      <ul className="mt-0.5 list-disc pl-5 space-y-0.5 text-black">
                        {proj.bullets
                          .filter((b) => b.trim())
                          .map((b, i) => (
                            <li key={i} className="pl-0.5">
                              {renderText(b, baseProj?.bullets[i])}
                            </li>
                          ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      case 'skills': {
        if (resume.skills.length === 0) return null;
        return (
          <section key="skills" className="mb-2.5">
            <h2 className="resume-section-header border-b border-black pb-[1px] mb-1.5 font-bold uppercase tracking-[0.02em] text-[1.02em] text-black">
              SKILLS
            </h2>
            <div className="space-y-0.5 text-black">
              {resume.skills.map((sk) => {
                const baseSk = baseResume?.skills.find((b) => b.id === sk.id);
                return (
                  <div
                    key={sk.id}
                    className="grid grid-cols-[160px_14px_1fr] items-baseline leading-[inherit]"
                  >
                    <span className="font-bold">{sk.category}</span>
                    <span>:</span>
                    <span>{renderText(sk.items, baseSk?.items)}</span>
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      case 'education': {
        if (resume.education.length === 0) return null;
        return (
          <section key="education" className="mb-2.5">
            <h2 className="resume-section-header border-b border-black pb-[1px] mb-1.5 font-bold uppercase tracking-[0.02em] text-[1.02em] text-black">
              EDUCATION
            </h2>
            <div className="space-y-1">
              {resume.education.map((edu) => {
                const instLine = [edu.institution.trim(), edu.location.trim()]
                  .filter(Boolean)
                  .join(', ');
                const dateLine = [edu.startDate.trim(), edu.endDate.trim()]
                  .filter(Boolean)
                  .join(' — ');
                return (
                  <div key={edu.id} className="resume-entry">
                    <div className="flex items-baseline justify-between gap-4 text-black">
                      <div>
                        <span className="font-bold">{instLine}</span>
                        {edu.degree.trim() && (
                          <>
                            <span> - </span>
                            <span className="italic">{edu.degree.trim()}</span>
                          </>
                        )}
                      </div>
                      <span className="shrink-0 font-bold tabular-nums">{dateLine}</span>
                    </div>
                    {edu.gpa.trim() && (
                      <div className="italic text-black">({edu.gpa.trim()})</div>
                    )}
                  </div>
                );
              })}
            </div>
          </section>
        );
      }

      case 'achievements': {
        if (resume.achievements.length === 0) return null;
        return (
          <section key="achievements" className="mb-1">
            <h2 className="resume-section-header border-b border-black pb-[1px] mb-1 font-bold uppercase tracking-[0.02em] text-[1.02em] text-black">
              ACHIEVEMENTS
            </h2>
            <div className="space-y-0.5 text-black">
              {resume.achievements
                .filter((a) => a.text.trim())
                .map((ach) => {
                  const baseAch = baseResume?.achievements.find((b) => b.id === ach.id);
                  return <div key={ach.id}>{renderText(ach.text, baseAch?.text)}</div>;
                })}
            </div>
          </section>
        );
      }
    }
  };

  return (
    <div
      className="origin-top transition-transform duration-150"
      style={{
        transform: `scale(${zoom})`,
        width: `${paperWidthMm}mm`,
        marginBottom: zoom < 1 ? `-${(1 - zoom) * 297}mm` : undefined,
      }}
    >
      <div
        className={`resume-sheet relative bg-white text-black shadow-md border border-slate-300/80 ${fontClass}`}
        style={{
          width: `${paperWidthMm}mm`,
          minHeight: `${paperHeightMm}mm`,
          padding: `${template.marginMm}mm ${template.marginMm + 2}mm`,
          fontSize: `${effectiveFontPt}pt`,
          lineHeight: effectiveLineHeight,
        }}
      >
        {/* Page 1 Boundary Marker (screen only) */}
        <div
          aria-hidden="true"
          className="no-print pointer-events-none absolute left-0 right-0 border-t border-dashed border-amber-400/75"
          style={{ top: `${paperHeightMm}mm` }}
        >
          <span className="absolute right-2 -top-4 rounded bg-amber-50 px-1.5 py-0.5 font-sans text-[10px] font-medium text-amber-700 border border-amber-200">
            Page 1 Break ({template.paperSize})
          </span>
        </div>

        {/* Header */}
        <header className="text-center mb-2.5">
          <h1 className="font-bold text-black leading-tight text-[1.75em]">
            {resume.profile.fullName.trim() || 'Your Name'}
          </h1>
          {resume.profile.headline.trim() && (
            <div className="text-black mt-0.5 text-[1.02em]">
              {renderText(
                resume.profile.headline,
                baseResume?.profile.headline
              )}
            </div>
          )}
          {contactItems.length > 0 && (
            <div className="mt-0.5 flex flex-wrap items-center justify-center gap-x-1.5 gap-y-0.5 text-[0.95em] text-black">
              {contactItems.map((node, idx) => (
                <React.Fragment key={idx}>
                  {idx > 0 && <span className="text-slate-700">|</span>}
                  {node}
                </React.Fragment>
              ))}
            </div>
          )}
        </header>

        {/* Ordered Sections */}
        {resume.sectionOrder.map((sec) => renderSection(sec))}
      </div>
    </div>
  );
};
