import {
  DEFAULT_TAILOR_CONFIG,
  DEFAULT_TEMPLATE_CONFIG,
  ResumeData,
  ResumeTemplateConfig,
  ResumeVersion,
  SAMPLE_RESUME,
  TailorConfig,
} from '../types/resume';
import { resumeToPlainText } from './atsAuditor';

const KEYS = {
  BASE_RESUME: 'foliocraft_base_resume_v1',
  BASE_SAVED_AT: 'foliocraft_base_saved_at_v1',
  VERSIONS: 'foliocraft_versions_v1',
  TEMPLATE: 'foliocraft_template_v1',
  TAILOR_CFG: 'foliocraft_tailor_cfg_v1',
};

export interface WorkspaceBackup {
  exportedAt: string;
  baseResume: ResumeData;
  versions: ResumeVersion[];
  templateConfig: ResumeTemplateConfig;
}

export function loadBaseResume(): { data: ResumeData; savedAt: string | null } {
  try {
    const raw = localStorage.getItem(KEYS.BASE_RESUME);
    const savedAt = localStorage.getItem(KEYS.BASE_SAVED_AT);
    if (raw) {
      return { data: JSON.parse(raw) as ResumeData, savedAt };
    }
  } catch {
    // ignore corrupted storage
  }
  return { data: structuredClone(SAMPLE_RESUME), savedAt: null };
}

export function saveBaseResume(data: ResumeData): string {
  const now = new Date().toISOString();
  localStorage.setItem(KEYS.BASE_RESUME, JSON.stringify(data));
  localStorage.setItem(KEYS.BASE_SAVED_AT, now);
  return now;
}

export function loadVersions(): ResumeVersion[] {
  try {
    const raw = localStorage.getItem(KEYS.VERSIONS);
    if (raw) {
      return JSON.parse(raw) as ResumeVersion[];
    }
  } catch {
    // ignore
  }
  return [];
}

export function saveVersions(versions: ResumeVersion[]): void {
  localStorage.setItem(KEYS.VERSIONS, JSON.stringify(versions));
}

export function loadTemplateConfig(): ResumeTemplateConfig {
  try {
    const raw = localStorage.getItem(KEYS.TEMPLATE);
    if (raw) {
      return { ...DEFAULT_TEMPLATE_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_TEMPLATE_CONFIG;
}

export function saveTemplateConfig(cfg: ResumeTemplateConfig): void {
  localStorage.setItem(KEYS.TEMPLATE, JSON.stringify(cfg));
}

export function loadTailorConfig(): TailorConfig {
  try {
    const raw = localStorage.getItem(KEYS.TAILOR_CFG);
    if (raw) {
      return { ...DEFAULT_TAILOR_CONFIG, ...JSON.parse(raw) };
    }
  } catch {
    // ignore
  }
  return DEFAULT_TAILOR_CONFIG;
}

export function saveTailorConfig(cfg: TailorConfig): void {
  localStorage.setItem(KEYS.TAILOR_CFG, JSON.stringify(cfg));
}

export function downloadFile(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function exportWorkspaceJson(
  baseResume: ResumeData,
  versions: ResumeVersion[],
  templateConfig: ResumeTemplateConfig
): void {
  const payload: WorkspaceBackup = {
    exportedAt: new Date().toISOString(),
    baseResume,
    versions,
    templateConfig,
  };
  const slug = (baseResume.profile.fullName || 'resume')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  downloadFile(`${slug}-foliocraft-backup.json`, JSON.stringify(payload, null, 2), 'application/json');
}

export function exportPlainTextResume(resume: ResumeData, versionName?: string): void {
  const slug = (versionName || resume.profile.fullName || 'resume')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-');
  downloadFile(`${slug}-ats.txt`, resumeToPlainText(resume), 'text/plain;charset=utf-8');
}
