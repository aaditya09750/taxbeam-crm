export interface ParsedCsvPayload {
  headers: string[];
  rows: Record<string, string>[];
}

function splitCsvRow(line: string): string[] {
  const result: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === "," && !inQuotes) {
      result.push(current.trim());
      current = "";
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseCsvText(rawText: string): ParsedCsvPayload {
  const lines = rawText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { headers: [], rows: [] };
  }

  const headers = splitCsvRow(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const cols = splitCsvRow(line);
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = cols[idx] ?? "";
    });
    return record;
  });

  return { headers, rows };
}

const ALIAS_MAP: Record<string, string[]> = {
  fullName: ["name", "fullname", "full name", "contact", "contactname", "leadname"],
  businessName: ["business", "businessname", "company", "entity", "firm"],
  email: ["email", "emailaddress", "mail"],
  phone: ["phone", "mobile", "phonenumber", "contactnumber"],
  serviceCategory: ["service", "servicecategory", "category", "taxservice"],
  source: ["source", "leadsource", "channel"],
  city: ["city", "location", "town"],
  state: ["state", "region"],
  notesSummary: ["notes", "remarks", "description"],
  assignedToEmail: ["owner", "assignee", "owneremail", "assignedto"],
};

export function autoMapLeadHeaders(headers: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  for (const header of headers) {
    const clean = header.toLowerCase().replace(/[^a-z0-9]/g, "");
    for (const [targetField, aliases] of Object.entries(ALIAS_MAP)) {
      if (aliases.some((alias) => alias.replace(/[^a-z0-9]/g, "") === clean)) {
        mapping[header] = targetField;
        break;
      }
    }
  }
  return mapping;
}
