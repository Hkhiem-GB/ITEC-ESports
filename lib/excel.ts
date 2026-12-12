import * as XLSX from 'xlsx'
import type { RosterTeam } from './types'

function normalizeKey(key: string): string {
    return key
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9]/g, '')
}

function findColumn(keys: string[], candidates: string[]): string | undefined {
    for (const key of keys) {
        const norm = normalizeKey(key)
        if (candidates.some((c) => norm.includes(c))) {
            return key
        }
    }
    return undefined
}

/**
 * Đọc file Excel (.xlsx, .xls, .csv) danh sách đội & thành viên.
 * Hỗ trợ cả:
 * 1) Mỗi dòng là 1 thành viên: [Tên team, Tên thành viên]
 * 2) Mỗi dòng là 1 đội: [Tên team, Thành viên 1, Thành viên 2, Thành viên 3, Thành viên 4]
 */
export function parseTeamsExcel(buffer: ArrayBuffer): RosterTeam[] {
    const workbook = XLSX.read(buffer, { type: 'array' })
    const sheetName = workbook.SheetNames[0]
    if (!sheetName) return []

    const sheet = workbook.Sheets[sheetName]
    const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet, { defval: '' })
    if (rows.length === 0) return []

    const keys = Object.keys(rows[0])
    const teamCol =
        findColumn(keys, ['tenteam', 'teamname', 'team', 'tendoi', 'doi']) ?? keys[0]

    const singleMemberCol = findColumn(keys, [
        'tenthanhvien',
        'thanhvien',
        'tuyenthu',
        'membername',
        'player',
    ])

    const multiMemberCols = keys.filter((k) => {
        if (k === teamCol) return false
        const norm = normalizeKey(k)
        return (
            norm.includes('thanhvien') ||
            norm.includes('member') ||
            norm.includes('player') ||
            norm.includes('tuyenthu') ||
            /^tv\d*$/.test(norm)
        )
    })

    const teamMap = new Map<string, { teamName: string; members: string[] }>()

    for (const row of rows) {
        const rawTeam = String(row[teamCol] ?? '').trim()
        if (!rawTeam) continue

        const key = rawTeam.toLowerCase()
        let entry = teamMap.get(key)
        if (!entry) {
            entry = { teamName: rawTeam, members: [] }
            teamMap.set(key, entry)
        }

        if (multiMemberCols.length > 1) {
            for (const col of multiMemberCols) {
                const name = String(row[col] ?? '').trim()
                if (name && !entry.members.includes(name)) {
                    entry.members.push(name)
                }
            }
        } else {
            const memberCol = singleMemberCol ?? keys.find((k) => k !== teamCol)
            if (memberCol) {
                const rawVal = String(row[memberCol] ?? '').trim()
                if (rawVal) {
                    // Hỗ trợ trường hợp ô chứa nhiều tên ngăn cách bằng dấu phẩy
                    const parts = rawVal.includes(',')
                        ? rawVal.split(',').map((s) => s.trim()).filter(Boolean)
                        : [rawVal]
                    for (const name of parts) {
                        if (!entry.members.includes(name)) {
                            entry.members.push(name)
                        }
                    }
                }
            }
        }
    }

    return Array.from(teamMap.values())
}

export function downloadSampleRosterExcel() {
    const sampleRows = [
        { 'Tên team': 'Team Alpha', 'Tên thành viên': 'Alpha_Player1' },
        { 'Tên team': 'Team Alpha', 'Tên thành viên': 'Alpha_Player2' },
        { 'Tên team': 'Team Alpha', 'Tên thành viên': 'Alpha_Player3' },
        { 'Tên team': 'Team Alpha', 'Tên thành viên': 'Alpha_Player4' },
        { 'Tên team': 'Team Phoenix', 'Tên thành viên': 'Phoenix_Player1' },
        { 'Tên team': 'Team Phoenix', 'Tên thành viên': 'Phoenix_Player2' },
        { 'Tên team': 'Team Phoenix', 'Tên thành viên': 'Phoenix_Player3' },
        { 'Tên team': 'Team Phoenix', 'Tên thành viên': 'Phoenix_Player4' },
    ]
    const worksheet = XLSX.utils.json_to_sheet(sampleRows)
    const workbook = XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(workbook, worksheet, 'DanhSachTeam')
    XLSX.writeFile(workbook, 'mau-danh-sach-tuyen-thu.xlsx')
}
