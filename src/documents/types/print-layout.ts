export type PrintTemplateModel = 'a4' | 'reduced';

export type PdfPrintLayout = 'a4' | 'thermal80';

export function pdfLayoutFromTemplate(model: PrintTemplateModel | undefined): PdfPrintLayout {
  return model === 'reduced' ? 'thermal80' : 'a4';
}
