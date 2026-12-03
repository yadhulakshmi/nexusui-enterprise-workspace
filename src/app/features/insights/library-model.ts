import { columns, ReportConfig, Subject, subjects } from './insight-model';

export interface Folder { readonly id:string; readonly name:string; readonly parent:string; }
interface DocumentVersion { readonly title:string; readonly body:string; readonly savedAt:string; readonly id?:string; readonly author?:string; }
export interface LocalDocument {
  readonly id:string; readonly title:string; readonly body:string; readonly folder:string; readonly project:string;
  readonly tags:string; readonly author:string; readonly updated:string; readonly versions:readonly DocumentVersion[]; readonly archived?:boolean; readonly favorite?:boolean;
}
export interface SavedReport extends ReportConfig { readonly id:string; readonly updated:string; }
export interface LibraryEvent { readonly id:string; readonly kind:'document'|'folder'|'report'|'support'; readonly label:string; readonly record:string; readonly at:string; readonly actor:string; }
export interface LibraryData {
  readonly version:1; readonly folders:readonly Folder[]; readonly documents:readonly LocalDocument[];
  readonly reports:readonly SavedReport[]; readonly history:readonly LibraryEvent[];
}
export const emptyLibrary = ():LibraryData => ({version:1,folders:[],documents:[],reports:[],history:[]});
const validText = (value:unknown,limit:number):value is string => typeof value==='string' && value.length<=limit;
const id = (value:unknown):value is string => validText(value,100) && /^[a-z0-9-]+$/i.test(value);
const stamp = (value:unknown):boolean => validText(value,40) && Number.isFinite(Date.parse(value));
const maxSize = 768 * 1024;
export const maxDocumentBytes = 64 * 1024;

export function parseLibrary(raw:unknown):LibraryData | undefined {
  if (!raw || typeof raw!=='object') { return undefined; }
  const value=raw as LibraryData;
  if (value.version!==1 || !Array.isArray(value.folders) || !Array.isArray(value.documents) || !Array.isArray(value.reports) ||
      !Array.isArray(value.history) || value.folders.length>75 || value.documents.length>50 || value.reports.length>30 || value.history.length>150) { return undefined; }
  if (![value.folders,value.documents,value.reports,value.history].every(group=>group.every(item=>item && id(item.id)) &&
      new Set(group.map(item=>item.id)).size===group.length) || new Blob([JSON.stringify(value)]).size>maxSize) { return undefined; }
  const folders=new Map(value.folders.map(item=>[item.id,item]));
  for (const folder of value.folders) {
    if (!validText(folder.name,100) || !folder.name.trim() || !validText(folder.parent,100)) { return undefined; }
    if (value.folders.some(other=>other.id!==folder.id && other.parent===folder.parent && typeof other.name==='string' &&
      other.name.toLowerCase()===folder.name.toLowerCase())) { return undefined; }
    let next=folder.parent;
    const visited=new Set([folder.id]);
    while (next) {
      if (visited.has(next) || !folders.has(next) || visited.size>16) { return undefined; }
      visited.add(next); next=folders.get(next)!.parent;
    }
  }
  const body = (text:unknown):text is string => validText(text,maxDocumentBytes) && !text.includes('\0') && new Blob([text]).size<=maxDocumentBytes;
  if (!value.documents.every(item=>validText(item.title,100) && !!item.title.trim() && body(item.body) &&
    (!item.folder || folders.has(item.folder)) && validText(item.project,100) && validText(item.tags,160) && validText(item.author,100) &&
    stamp(item.updated) && (item.archived===undefined || typeof item.archived==='boolean') &&
    (item.favorite===undefined || typeof item.favorite==='boolean') && Array.isArray(item.versions) && item.versions.length<=5 && item.versions.every((version:DocumentVersion)=>version &&
      validText(version.title,100) && body(version.body) && stamp(version.savedAt) && (version.id===undefined || id(version.id)) &&
      (version.author===undefined || validText(version.author,100))))) { return undefined; }
  if (!value.reports.every(item=>validText(item.name,100) && !!item.name.trim() && subjects.includes(item.subject) &&
    stamp(item.updated) && (item.description===undefined || validText(item.description,500)) &&
    (item.sort===undefined || item.sort==='name' || item.sort==='reverse') && item.filter && typeof item.filter==='object' && !Array.isArray(item.filter) &&
    Array.isArray(item.columns) && item.columns.length && item.columns.every((name:unknown)=>typeof name==='string' && columns[item.subject as Subject].includes(name)))) { return undefined; }
  if (!value.history.every(item=>['document','folder','report','support'].includes(item.kind) && validText(item.label,160) &&
    validText(item.record,100) && validText(item.actor,100) && stamp(item.at))) { return undefined; }
  return value;
}

