import { maxDocumentBytes } from './library-model';

export async function readLocalText(file:File):Promise<string> {
  if (!/\.(txt|csv)$/i.test(file.name) || !['','text/plain','text/csv','application/csv','application/vnd.ms-excel'].includes(file.type) ||
      file.size>maxDocumentBytes) { throw new Error('Choose a UTF-8 .txt or .csv file up to 64 KiB.'); }
  const body=new TextDecoder('utf-8',{fatal:true}).decode(await file.arrayBuffer());
  if (/\x00|^\s*(?:<\?xml|<!doctype\s+html|<html\b|<svg\b|%PDF-)/i.test(body)) { throw new Error('Choose a plain-text document.'); }
  return body;
}

