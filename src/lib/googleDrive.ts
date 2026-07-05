export interface DriveFile {
  id: string;
  name: string;
  mimeType: string;
  size?: string;
  createdTime?: string;
}

const FOLDER_ID = "1UosWLQAouidWfY1KgevIfrbV1A_AX-u7";

/**
 * List files inside the configured Narsapur Booth Voters Google Drive folder.
 */
export async function listFolderFiles(accessToken: string): Promise<DriveFile[]> {
  const q = `'${FOLDER_ID}' in parents and trashed = false`;
  const fields = "files(id,name,mimeType,size,createdTime)";
  const url = `https://www.googleapis.com/drive/v3/files?q=${encodeURIComponent(q)}&fields=${encodeURIComponent(fields)}&orderBy=name`;

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive API error (${response.status}): ${errText}`);
  }

  const data = await response.json();
  return data.files || [];
}

/**
 * Download file content. Handles Google Sheets natively by exporting to CSV format.
 */
export async function getFileContent(accessToken: string, file: DriveFile): Promise<string> {
  const isGoogleDoc = file.mimeType.startsWith("application/vnd.google-apps.");
  let url = `https://www.googleapis.com/drive/v3/files/${file.id}?alt=media`;

  if (file.mimeType === "application/vnd.google-apps.spreadsheet") {
    // Export Google Sheets as CSV
    url = `https://www.googleapis.com/drive/v3/files/${file.id}/export?mimeType=text/csv`;
  } else if (isGoogleDoc) {
    // Other Google files (Docs, etc.) exported as text/plain if possible
    url = `https://www.googleapis.com/drive/v3/files/${file.id}/export?mimeType=text/plain`;
  }

  const response = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!response.ok) {
    const errText = await response.text();
    throw new Error(`Google Drive download error (${response.status}): ${errText}`);
  }

  return response.text();
}
