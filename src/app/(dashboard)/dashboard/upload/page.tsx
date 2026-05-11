import { ResumeUploadDropzone } from "@/components/dashboard/upload-dropzone";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { MAX_RESUME_BYTES } from "@/lib/constants";
import { formatBytes } from "@/lib/utils";

export const metadata = { title: "Upload resume" };

export default function UploadPage() {
  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold">Upload a resume</h1>
        <p className="text-sm text-muted-foreground mt-1">
          PDFs only, up to {formatBytes(MAX_RESUME_BYTES)}. We extract the text
          and run analysis on demand — your file is never used to train AI.
        </p>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Drop your PDF</CardTitle>
        </CardHeader>
        <CardContent>
          <ResumeUploadDropzone />
        </CardContent>
      </Card>
      <Card className="bg-muted/30">
        <CardContent className="p-5 text-sm text-muted-foreground space-y-2">
          <p className="font-medium text-foreground">Tips for the best score:</p>
          <ul className="list-disc list-inside space-y-1">
            <li>Use a single-column layout — multi-column resumes confuse ATS parsers.</li>
            <li>Keep section headings standard: <em>Experience</em>, <em>Skills</em>, <em>Education</em>.</li>
            <li>Quantify achievements (numbers, percentages, scope).</li>
            <li>Save as PDF (not scanned image) so text is selectable.</li>
          </ul>
        </CardContent>
      </Card>
    </div>
  );
}
