# Angular Multi-Format Document Viewer (View-Only and Read-Only)

## Description and Purpose

This sample shows how to build an Angular app that opens DOCX, PPTX and PDF files in the browser for viewing only. Users can read and navigate the documents. They cannot edit, copy, print or download them.

The app uses three Syncfusion components:

| Format | Syncfusion component |
|---|---|
| DOCX | Angular Document Editor (`ejs-documenteditorcontainer`) |
| PPTX | Angular PowerPoint Editor (`ejs-pptxeditor`) |
| PDF | Angular PDF Viewer (`ejs-pdfviewer`) |

A small ASP.NET Core web service handles the **Import** request for the DOCX viewer. When a user opens a Word file, the service converts it to SFDT, the JSON format the Document Editor reads. The PDF and PPTX viewers run fully in the browser and do not need the service.

Use this sample when you need to show documents to users and keep the content protected.

## Features

### 1. Home page with a viewer for each format

The home page has one button for each viewer. Each viewer is lazy-loaded through its own route.

```ts
export const routes: Routes = [
  { path: '', component: Home },
  { path: 'docx', loadComponent: () => import('./DOCX/docx-viewer').then((m) => m.DocxViewer) },
  { path: 'pptx', loadComponent: () => import('./PPT/ppt-viewer').then((m) => m.PptViewer) },
  { path: 'pdf', loadComponent: () => import('./PDF/pdf-viewer').then((m) => m.PdfViewer) },
  { path: '**', redirectTo: '' },
];
```

### 2. Read-only DOCX viewer (Document Editor)

The Document Editor opens with editing restricted. Selection, the context menu, print and every export option are turned off.

```ts
editor.isReadOnly = true;
editor.enableSelection = false;
editor.enableContextMenu = false;
editor.enablePrint = false;
editor.enableSfdtExport = false;
editor.enableWordExport = false;
editor.enableTextExport = false;
editor.enableOptionsPane = false;
editor.enableLocalPaste = false;
```

The file menu keeps only **Open**. New, Export and Print are removed.

```html
<ejs-documenteditorcontainer
  [enableToolbar]="true"
  toolbarMode="Ribbon"
  [fileMenuItems]="['Open']"
  [serviceUrl]="serviceUrl"
  [restrictEditing]="true">
</ejs-documenteditorcontainer>
```

### 3. Import through the ASP.NET Core web service

When the user chooses **Open**, the Document Editor posts the file to the `serviceUrl`. The `Import` endpoint reads the file with the Syncfusion Word Editor library and returns SFDT.

Client side:

```ts
readonly serviceUrl = new URL('api/documenteditor/', document.baseURI).href;
```

Server side:

```csharp
[HttpPost("Import")]
[RequestSizeLimit(MaxUploadBytes)]
public IActionResult Import(IFormFile files)
{
    var format = GetFormatType(Path.GetExtension(files.FileName));
    using var stream = new MemoryStream();
    files.CopyTo(stream);
    stream.Position = 0;

    var document = EJ2Document.Load(stream, format.Value);
    var sfdt = Newtonsoft.Json.JsonConvert.SerializeObject(document);
    return Content(sfdt, "application/json");
}
```

The endpoint accepts DOCX, DOCM, DOTX, DOTM, DOC, DOT, RTF, TXT and WordML (XML) files up to 30 MB. It rejects empty uploads and unsupported file types.

### 4. Clipboard and shortcut blocking in the DOCX viewer

Copy, cut, paste, drag and drop, and the right-click menu are blocked. The editor's `keyDown` event also blocks Ctrl/Cmd + C, X, S and P. Any selection is collapsed as soon as it is made.

```ts
editor.keyDown = (args: DocumentEditorKeyDownEventArgs) => {
  const keyCode = args.event.which || args.event.keyCode;
  const isCtrlKey = args.event.ctrlKey || args.event.metaKey || keyCode === 17;
  if (isCtrlKey && [67, 88, 83, 80].includes(keyCode)) {
    args.event.preventDefault();
    args.isHandled = true;
  }
};
```

### 5. View-only PPTX viewer (PowerPoint Editor)

The PowerPoint Editor shows the slides with a toolbar, thumbnails, zoom, navigation and slide show. Printing, download, copy and text selection are disabled, and the copy, save and print shortcuts are blocked.

```html
<ejs-pptxeditor
  [enablePrint]="false"
  [enableDownload]="false"
  [enableCopy]="false"
  [enableTextSelection]="false"
  (keyDown)="onKeyDown($event)">
</ejs-pptxeditor>
```

### 6. View-only PDF viewer (PDF Viewer)

The PDF Viewer runs in the browser. It turns off text selection, download, print, annotations, form fields, comments and handwritten signatures. The `downloadStart` event is also cancelled as a safeguard. The viewer loads its PDFium files from the `ej2-pdfviewer-lib` folder, which the build copies into the output.

```html
<ejs-pdfviewer
  [resourceUrl]="resourceUrl"
  [enableTextSelection]="false"
  [enableDownload]="false"
  [enablePrint]="false"
  [enableAnnotation]="false"
  [enableFormFields]="false"
  [enableCommentPanel]="false"
  (downloadStart)="onDownloadStart($event)">
</ejs-pdfviewer>
```

```ts
readonly resourceUrl = new URL('ej2-pdfviewer-lib', document.baseURI).href;

onDownloadStart(args: DownloadStartEventArgs): void {
  args.cancel = true;
}
```

### 7. Hosting under a base path

The sample can run under `/angular-multiformat-viewer`, for example on Azure Linux App Service behind a Google Cloud load balancer on a custom domain.

- The Angular `azure` build configuration sets `<base href="/angular-multiformat-viewer/">` and writes the output to the web service's `wwwroot` folder.
- The viewers build their URLs from `document.baseURI` (`resourceUrl` for the PDF Viewer, `serviceUrl` for the Document Editor), so they follow the base path.
- The web service serves the Angular files, handles deep links such as `/angular-multiformat-viewer/pdf`, and accepts forwarded headers from the proxies.

```csharp
var basePath = builder.Configuration["BasePath"] ?? "/angular-multiformat-viewer";

app.UseForwardedHeaders();
app.UsePathBase(basePath);
app.UseRouting();            // after UsePathBase, so endpoints match without the prefix
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapControllers();
app.MapFallbackToFile("index.html");
```

## Folder Structure

```
angular-multiformat-document-viewer-viewonly-readonly/
├── ClientSide-FileFormat-App/          Angular application
│   ├── angular.json
│   ├── package.json                    Includes the build:azure script
│   ├── proxy.conf.json                 Dev-server proxy to the web service
│   └── src/
│       ├── index.html
│       ├── main.ts
│       ├── styles.css                  Syncfusion theme styles
│       └── app/
│           ├── app.ts                  Root component with the router outlet
│           ├── app.config.ts           Application providers
│           ├── app.routes.ts           Routes for the home page and the viewers
│           ├── viewer.css              Shared viewer header styles
│           ├── home/home.ts            Home page with the viewer buttons
│           ├── DOCX/docx-viewer.ts     Read-only Document Editor
│           ├── PPT/ppt-viewer.ts       View-only PowerPoint Editor
│           └── PDF/pdf-viewer.ts       View-only PDF Viewer
└── ServerSide/
    └── ASP.NET Core/                   Web service for the DOCX Import and the Angular host
        ├── Controllers/DocumentEditorController.cs   Import endpoint
        ├── Program.cs                  Base path, forwarded headers, static files and routing
        ├── Properties/launchSettings.json   Local URLs (https://localhost:7194)
        ├── wwwroot/                    Angular build output (created by npm run build:azure)
        ├── appsettings.json
        └── ServerSide.csproj           Syncfusion Word Editor server package
```

## How to Run the Sample

### Prerequisites

- Node.js and npm
- .NET SDK 10.0
- A Syncfusion license key. The Syncfusion components show a license banner without one. See [Syncfusion license key help](https://help.syncfusion.com/common/essential-studio/licensing/overview).

### 1. Start the web service

```bash
cd "ServerSide/ASP.NET Core"
dotnet run --launch-profile https
```

The service listens on `https://localhost:7194`. If the browser does not trust the development certificate, run `dotnet dev-certs https --trust` once.

Keep the service running while you use the DOCX viewer. The PDF and PPTX viewers do not need it.

### 2. Start the Angular app

In a second terminal:

```bash
cd ClientSide-FileFormat-App
npm install
npm start
```

Open `http://localhost:4200`. The dev server forwards `/api` requests to the web service through `proxy.conf.json`.

### 3. Try the viewers

1. Select **DOCX Viewer**, choose **File > Open**, and pick a Word file. The web service imports it and the editor shows it in read-only mode.
2. Select **PPTX Viewer** and open a presentation.
3. Select **PDF Viewer** and open a PDF.
4. Try to copy, print or download in each viewer. These actions are blocked.

## Deploy to Azure Linux App Service under a base path

The sample is published as one ASP.NET Core app. It serves the Angular files and the Import endpoint under `/angular-multiformat-viewer`. Because the Angular files and the API share one origin, no cross-origin setup is needed.

1. Build the Angular app into the web service:

   ```bash
   cd ClientSide-FileFormat-App
   npm install
   npm run build:azure
   ```

2. Publish the web service:

   ```bash
   cd "../ServerSide/ASP.NET Core"
   dotnet publish -c Release -o ./publish
   ```

3. Deploy the `publish` folder to an Azure App Service that runs on Linux with the .NET 10 runtime.
4. If you use a different base path, change both the `baseHref` in the `azure` configuration of `angular.json` and the `BasePath` app setting (the default is `/angular-multiformat-viewer`).
5. In the Google Cloud load balancer, route `/angular-multiformat-viewer/*` on your custom domain to the App Service. If the load balancer removes the prefix before forwarding, the service still works.
6. Open `https://<your-domain>/angular-multiformat-viewer/`.

The load balancer and App Service send `X-Forwarded-For`, `X-Forwarded-Proto` and `X-Forwarded-Host`. The service reads them, so links and redirects use the public host and HTTPS.

