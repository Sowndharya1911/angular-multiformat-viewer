using Microsoft.AspNetCore.Mvc;
using EJ2Document = Syncfusion.EJ2.DocumentEditor.WordDocument;
using EJ2FormatType = Syncfusion.EJ2.DocumentEditor.FormatType;

namespace ServerSide.Controllers;

[ApiController]
[Route("api/[controller]")]
public class DocumentEditorController : ControllerBase
{
    private const long MaxUploadBytes = 30 * 1024 * 1024;

    // POST api/DocumentEditor/Import  (multipart/form-data, field "files")
    // Converts DOCX/DOC/RTF/TXT/WordML into SFDT JSON for the client editor.
    [HttpPost("Import")]
    [RequestSizeLimit(MaxUploadBytes)]
    public IActionResult Import(IFormFile files)
    {
        if (files == null || files.Length == 0)
            return BadRequest("No file was uploaded.");

        var format = GetFormatType(Path.GetExtension(files.FileName));
        if (format == null)
            return BadRequest("Unsupported file type.");

        try
        {
            using var stream = new MemoryStream();
            files.CopyTo(stream);
            stream.Position = 0;

            var document = EJ2Document.Load(stream, format.Value);
            var sfdt = Newtonsoft.Json.JsonConvert.SerializeObject(document);
            return Content(sfdt, "application/json");
        }
        catch (Exception)
        {
            return BadRequest("The document could not be imported.");
        }
    }

    private static EJ2FormatType? GetFormatType(string extension) =>
        extension.ToLowerInvariant() switch
        {
            ".dotx" or ".docx" or ".docm" or ".dotm" => EJ2FormatType.Docx,
            ".dot" or ".doc" => EJ2FormatType.Doc,
            ".rtf" => EJ2FormatType.Rtf,
            ".txt" => EJ2FormatType.Txt,
            ".xml" => EJ2FormatType.WordML,
            _ => null
        };
}
