import { Component, HostListener, ViewChild } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ButtonModule } from '@syncfusion/ej2-angular-buttons';
import {
  DocumentEditorContainerComponent,
  DocumentEditorContainerModule,
  DocumentEditorKeyDownEventArgs,
  FileMenuItemType,
  RibbonService,
  ToolbarService,
} from '@syncfusion/ej2-angular-documenteditor';
import { injectAllModules } from '@syncfusion/ej2-documenteditor/src/document-editor/all-modules';

// The container needs the editor's core modules (selection, export, ...) to be registered.
injectAllModules();

@Component({
  selector: 'app-docx-viewer',
  standalone: true,
  imports: [DocumentEditorContainerModule, ButtonModule, RouterLink],
  // RibbonService is required for toolbarMode="Ribbon".
  providers: [ToolbarService, RibbonService],
  template: `
    <header class="viewer-header">
      <a ejs-button routerLink="/" cssClass="e-outline">&larr; Back</a>
      <h2>DOCX Viewer (read-only)</h2>
    </header>
    <ejs-documenteditorcontainer
      id="container"
      #documenteditorObj
      height="calc(100vh - 48px)"
      style="width:100%;display:block"
      [enableToolbar]="true"
      toolbarMode="Ribbon"
      [fileMenuItems]="fileMenuItems"
      [serviceUrl]="serviceUrl"
      [restrictEditing]="true"
      [documentEditorSettings]="documentEditorSettings"
      (created)="onCreated()"
      (selectionChange)="onSelectionChange()">
    </ejs-documenteditorcontainer>
  `,
  styleUrl: '../viewer.css',
})
export class DocxViewer {
  @ViewChild('documenteditorObj') container!: DocumentEditorContainerComponent;

  // ASP.NET Core web service (ServerSide project) that handles the Import request.
  // Resolved from <base href>, so it works under /angular-multiformat-viewer/ and,
  // through the dev-server proxy (proxy.conf.json), on localhost.
  readonly serviceUrl = new URL('api/documenteditor/', document.baseURI).href;

  // File menu offers only "Open": New, Export (download) and Print are removed.
  readonly fileMenuItems: FileMenuItemType[] = ['Open'];

  readonly documentEditorSettings = { showRuler: false };

  // Block copy, cut, paste, drag and the right-click menu from the mouse and clipboard.
  @HostListener('copy', ['$event'])
  @HostListener('cut', ['$event'])
  @HostListener('paste', ['$event'])
  @HostListener('contextmenu', ['$event'])
  @HostListener('dragstart', ['$event'])
  @HostListener('drop', ['$event'])
  onBlocked(e: Event): void {
    e.preventDefault();
  }

  onCreated(): void {
    const editor = this.container.documentEditor;

    // Block Ctrl/Cmd + C (copy), X (cut), S (save) and P (print).
    editor.keyDown = (args: DocumentEditorKeyDownEventArgs) => {
      const keyCode = args.event.which || args.event.keyCode;
      const isCtrlKey = args.event.ctrlKey || args.event.metaKey || keyCode === 17;
      if (isCtrlKey && [67, 88, 83, 80].includes(keyCode)) {
        args.event.preventDefault();
        args.isHandled = true;
      }
    };

    editor.isReadOnly = true;
    editor.enableSelection = false;
    editor.enableContextMenu = false;
    editor.enablePrint = false;
    editor.enableSfdtExport = false;
    editor.enableWordExport = false;
    editor.enableTextExport = false;
    editor.enableOptionsPane = false;
    editor.enableLocalPaste = false;
  }

  // Collapse any selection as soon as it is made, so there is nothing to copy or annotate.
  onSelectionChange(): void {
    const selection = this.container.documentEditor.selection;
    if (!selection.isEmpty) {
      selection.movePreviousPosition();
    }
  }
}
