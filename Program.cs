using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using System.Xml;
using System.Xml.Linq;

var builder = WebApplication.CreateBuilder(args);
builder.WebHost.ConfigureKestrel(o => o.Limits.MaxRequestBodySize = 2_200_000);
var app = builder.Build();
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapGet("/api/health", () => new { status = "ok" });
app.MapPost("/api/preview", (PreviewRequest request) => Results.Ok(PlanMerger.Preview(request.Files ?? [])));
app.Run();

record PlanFile(string Name, string Xml);
record PreviewRequest(PlanFile[]? Files);
record Issue(string Rule, string File, int? Line, string Message);
record RoomPreview(string Name, string Source, string WidthMm, string HeightMm, string Finish, string Change);
record PreviewResult(RoomPreview[] Rooms, Issue[] Issues, string? OutputXml);

static class PlanMerger
{
    internal const int MaxLength = 250_000;
    public static PreviewResult Preview(PlanFile[] files)
    {
        var issues = new List<Issue>();
        var rooms = new List<RoomPreview>();
        var merged = new XElement("cabinet-plan", new XAttribute("version", "1"));
        var names = new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        if (files.Length is < 2 or > 8)
            return new([], [new("PLAN-001", "", null, "Select 2 to 8 XML files.")], null);
        foreach (var file in files)
        {
            if (file is null) { issues.Add(new("XML-001", "", null, "Missing file.")); continue; }
            var name = string.IsNullOrWhiteSpace(file.Name) ? "Untitled file" : file.Name;
            if (string.IsNullOrWhiteSpace(file.Xml) || file.Xml.Length > MaxLength)
            { issues.Add(new("XML-001", name, null, "XML is empty or exceeds the size limit.")); continue; }
            XDocument doc;
            try
            {
                using var input = new StringReader(file.Xml);
                using var reader = XmlReader.Create(input, new XmlReaderSettings
                {
                    DtdProcessing = DtdProcessing.Prohibit, XmlResolver = null,
                    MaxCharactersInDocument = MaxLength, IgnoreComments = true,
                    IgnoreProcessingInstructions = true
                });
                doc = XDocument.Load(reader, LoadOptions.SetLineInfo);
            }
            catch (XmlException ex) { issues.Add(new("XML-001", name, ex.LineNumber > 0 ? ex.LineNumber : null, "Not valid XML for this tool. DTDs are not accepted.")); continue; }

            var root = doc.Root;
            if (root?.Name != "cabinet-plan" || (string?)root.Attribute("version") != "1" ||
                root.Attributes().Any(a => a.Name != "version") || !OnlyWhitespace(root) ||
                root.Elements().Any(e => e.Name != "room") || !root.Elements("room").Any())
            { issues.Add(new("XML-002", name, Line(root), "Expected a cabinet-plan version 1 with one or more room elements.")); continue; }
            foreach (var room in root.Elements("room"))
            {
                int? line = Line(room);
                var title = ((string?)room.Attribute("name"))?.Trim();
                var measures = room.Elements("measurements").ToArray();
                var finishes = room.Elements("finish").ToArray();
                if (title is null || title.Length is < 1 or > 80 || !OnlyWhitespace(room) ||
                    room.Attributes().Any(a => a.Name != "name") ||
                    measures.Length != 1 || finishes.Length > 1 ||
                    room.Elements().Any(e => e.Name != "measurements" && e.Name != "finish") ||
                    (finishes.Length == 1 && (finishes[0].HasElements || finishes[0].HasAttributes || finishes[0].Value.Length > 100)))
                { issues.Add(new("ROOM-001", name, line, "A room needs a name, one measurements element and at most one finish.")); continue; }

                var dims = measures[0];
                var width = (string?)dims.Attribute("width-mm");
                var height = (string?)dims.Attribute("height-mm");
                if (dims.HasElements || !OnlyWhitespace(dims) || dims.Attributes().Any(a => a.Name != "width-mm" && a.Name != "height-mm") ||
                    !ValidDim(width) || !ValidDim(height))
                { issues.Add(new("ROOM-002", name, Line(dims), $"“{title}” needs a positive width and height in millimetres.")); continue; }
                if (!names.TryAdd(title, name))
                { issues.Add(new("ROOM-003", name, line, $"Duplicate room “{title}” was already defined in {names[title]}.")); continue; }

                var finish = finishes.FirstOrDefault()?.Value;
                rooms.Add(new(title, name, width!, height!, finish ?? "", "Added unchanged"));
                merged.Add(new XElement("room", new XAttribute("name", title),
                    new XElement("measurements", new XAttribute("width-mm", width!), new XAttribute("height-mm", height!)),
                    finish is null ? null : new XElement("finish", finish)));
            }
        }
        return new(rooms.ToArray(), issues.ToArray(), issues.Count == 0 ? merged.ToString() + "\n" : null);
    }
    static bool ValidDim(string? s) => s is { Length: > 0 and <= 18 } &&
        Regex.IsMatch(s, @"^[0-9]+(?:\.[0-9]+)?$") &&
        decimal.TryParse(s, NumberStyles.AllowDecimalPoint, CultureInfo.InvariantCulture, out var x) && x > 0;
    static bool OnlyWhitespace(XElement x) => x.Nodes().OfType<XText>().All(t => string.IsNullOrWhiteSpace(t.Value));
    static int? Line(XObject? x) => x is IXmlLineInfo l && l.HasLineInfo() ? l.LineNumber : null;
}