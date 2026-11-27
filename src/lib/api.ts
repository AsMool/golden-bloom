import { AUTH_URL, DATA_API_URL } from './config'
import type { CategoryId, Gender, Member, Note, Paper, QueuedNote, ReportReason, Sort, Stats } from './types'

// A short-lived anonymous token for the Data API, fetched once and reused until it is about to expire.
let token: { value: string; expiresAt: number } | null = null
async function anonymousToken(fresh = false): Promise<string> {
  if (!fresh && token && token.expiresAt - 60 > Date.now() / 1000) return token.value
  const res = await fetch(`${AUTH_URL}/token/anonymous`)
  if (!res.ok) throw new Error('token')
  const body = (await res.json()) as { token: string; expires_at: number }
  token = { value: body.token, expiresAt: body.expires_at }
  return token.value
}

type RpcResult = { data: unknown; error: { code?: string; message: string } | null }
async function rpc(fn: string, args: Record<string, unknown>, retry = true): Promise<RpcResult> {
  const res = await fetch(`${DATA_API_URL}/rpc/${fn}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${await anonymousToken(!retry)}` },
    body: JSON.stringify(args),
  })
  if (res.status === 401 && retry) return rpc(fn, args, false)
  const text = await res.text()
  const body = text ? JSON.parse(text) : null
  if (!res.ok) return { data: null, error: body ?? { message: res.statusText } }
  return { data: body, error: null }
}

// The database answers with a short code (unkind_words, slow_down...) when it says no.
export class GardenError extends Error {
  code: string
  constructor(code: string) {
    super(code)
    this.code = code
  }
}

async function call<T>(fn: string, args: Record<string, unknown> = {}): Promise<T> {
  let result
  try {
    result = await rpc(fn, args)
  } catch {
    throw new GardenError('network')
  }
  const { data, error } = result
  if (error) throw new GardenError(error.code === 'P0001' ? error.message : 'network')
  return data as T
}

export const api = {
  join: (o: { firstName: string; lastName: string; age: number; gender: Gender; password: string }) =>
    call<{ key: string; member: Member }>('sign_up', {
      p_first_name: o.firstName,
      p_last_name: o.lastName,
      p_age: o.age,
      p_gender: o.gender,
      p_password: o.password,
    }),
  // a wrong name or password comes back as an answer, not an error (see log_in in the database)
  logIn: async (firstName: string, lastName: string, password: string) => {
    const res = await call<{ ok: boolean; error?: string; key?: string; member?: Member }>('log_in', {
      p_first_name: firstName,
      p_last_name: lastName,
      p_password: password,
    })
    if (!res.ok || !res.key || !res.member) throw new GardenError(res.error ?? 'wrong_login')
    return { key: res.key, member: res.member }
  },
  me: (key: string) => call<Member>('me', { p_key: key }),
  updateMe: (key: string, firstName: string, lastName: string, age: number, gender: Gender) =>
    call<Member>('update_profile', { p_key: key, p_first_name: firstName, p_last_name: lastName, p_age: age, p_gender: gender }),
  changePassword: async (key: string, oldPassword: string, newPassword: string) => {
    const res = await call<{ ok: boolean; error?: string }>('change_password', {
      p_key: key,
      p_old_password: oldPassword,
      p_new_password: newPassword,
    })
    if (!res.ok) throw new GardenError(res.error ?? 'wrong_password')
  },
  resetPassword: (key: string, firstName: string, lastName: string) =>
    call<{ ok: boolean; error?: string; name?: string; temp_password?: string }>('reset_password', {
      p_key: key,
      p_first_name: firstName,
      p_last_name: lastName,
    }),
  leave: (key: string) => call<boolean>('leave_garden', { p_key: key }),

  listNotes: (o: { key: string | null; category?: CategoryId | null; sort?: Sort; limit?: number; offset?: number }) =>
    call<Note[]>('list_notes', {
      p_key: o.key,
      p_category: o.category ?? null,
      p_sort: o.sort ?? 'new',
      p_limit: o.limit ?? 24,
      p_offset: o.offset ?? 0,
    }),
  getNote: (id: string, key: string | null) => call<Note | null>('get_note', { p_note_id: id, p_key: key }),
  randomNote: (key: string | null, exclude: string | null) =>
    call<Note | null>('random_note', { p_key: key, p_category: null, p_exclude: exclude }),
  stats: () => call<Stats>('garden_stats'),
  myNotes: (key: string) => call<Note[]>('my_notes', { p_key: key }),
  lovedNotes: (key: string) => call<Note[]>('loved_notes', { p_key: key }),

  postNote: (o: { key: string; category: CategoryId; body: string; recipient: string | null; paper: Paper; confirm: boolean }) =>
    call<Note>('post_note', {
      p_key: o.key,
      p_category: o.category,
      p_body: o.body,
      p_recipient: o.recipient,
      p_paper: o.paper,
      p_confirm: o.confirm,
    }),
  toggleLike: (key: string, id: string) => call<{ liked: boolean; hearts: number }>('toggle_like', { p_key: key, p_note_id: id }),
  recordShare: (id: string, key: string | null) => call<{ shares: number }>('record_share', { p_note_id: id, p_key: key }),
  report: (key: string, id: string, reason: ReportReason) =>
    call<{ reported: boolean; hidden: boolean }>('report_note', { p_key: key, p_note_id: id, p_reason: reason }),
  deleteNote: (key: string, id: string) => call<boolean>('delete_note', { p_key: key, p_note_id: id }),

  claimModerator: (key: string, code: string) =>
    call<{ ok: boolean; error?: string; member?: Member }>('claim_moderator', { p_key: key, p_code: code }),
  moderationQueue: (key: string) => call<QueuedNote[]>('moderation_queue', { p_key: key }),
  moderate: (key: string, id: string, action: 'keep' | 'remove') =>
    call<boolean>('moderate_note', { p_key: key, p_note_id: id, p_action: action }),
}
