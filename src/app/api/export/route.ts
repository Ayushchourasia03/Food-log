import { NextResponse } from 'next/server';
import { getUser } from '@/lib/auth';
import { exportRows } from '@/lib/db';

/** A spreadsheet cell. Text starting like a formula is quoted so a spreadsheet will not run it. */
const cell = (v: unknown) => {
  let s = v === null || v === undefined ? '' : String(v);
  if (typeof v === 'string' && /^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replaceAll('"', '""')}"`;
};

export async function GET() {
  const user = await getUser();
  if (!user) return NextResponse.json({ error: 'You are logged out.' }, { status: 401 });
  const blocks = Object.entries(await exportRows(user.id)).map(([name, rows]) => {
    if (!rows.length) return `${cell(name)}\r\n${cell('nothing yet')}`;
    const cols = Object.keys(rows[0]).filter((c) => c !== 'user_id' && c !== 'id');
    return [cell(name), cols.map(cell).join(','), ...rows.map((r) => cols.map((c) => cell(r[c])).join(','))].join('\r\n');
  });
  return new NextResponse(blocks.join('\r\n\r\n'), {
    headers: {
      'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store',
      'content-disposition': 'attachment; filename="health-log.csv"',
    },
  });
}
