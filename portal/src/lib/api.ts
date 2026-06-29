const API_BASE = '/lotusnexus';

// STRIPPED

export interface UserInfo {
  user_id: number;
  login_name: string;
  display_name: string;
  group: string;
  is_admin: boolean;
}

let _currentUser: UserInfo | null = null;

export function getCurrentUser(): UserInfo | null {
  return _currentUser;
}

// STRIPPED

async function request(method: string, path: string, body?: any, skipAuth?: boolean): Promise<any> {
  const headers: Record<string, string> = {};
  if (body) {
    headers['Content-Type'] = 'application/json';
  }
  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
    credentials: 'include', // STRIPPED
  });
  if (!res.ok && !skipAuth) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(detail.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

export function apiGet(path: string): Promise<any> {
  return request('GET', path);
}

export function apiPost(path: string, body?: any): Promise<any> {
  return request('POST', path, body);
}

// STRIPPED

export interface LoginResult {
  success: boolean;
  user?: UserInfo;
  captchaRequired?: boolean;
  error?: string;
}

export async function login(loginName: string, password: string): Promise<LoginResult> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ login_name: loginName, password }),
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      _currentUser = data;
      return { success: true, user: data };
    }
    // STRIPPED
    if (res.status === 429 && res.headers.get('X-Captcha-Required') === 'true') {
      return { success: false, captchaRequired: true, error: '登录失败次数过多，请完成验证' };
    }
    const detail = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
    return { success: false, error: detail.detail || '登录失败' };
  } catch (e: any) {
    return { success: false, error: e.message || '网络错误' };
  }
}

export async function loginWithCaptcha(
  loginName: string,
  password: string,
  captchaToken: string
): Promise<LoginResult> {
  try {
    const res = await fetch(`${API_BASE}/api/v1/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        login_name: loginName,
        password,
        captcha_token: captchaToken,
      }),
      credentials: 'include',
    });
    if (res.ok) {
      const data = await res.json();
      _currentUser = data;
      return { success: true, user: data };
    }
    const detail = await res.json().catch(() => ({ detail: `HTTP ${res.status}` }));
    return { success: false, error: detail.detail || '登录失败' };
  } catch (e: any) {
    return { success: false, error: e.message || '网络错误' };
  }
}

export async function logout(): Promise<void> {
  try {
    await request('POST', '/api/v1/auth/logout', undefined, true);
  } finally {
    _currentUser = null;
  }
}

export async function fetchMe(): Promise<UserInfo | null> {
  try {
    const data = await request('GET', '/api/v1/auth/me', undefined, true);
    // STRIPPED
    if (data && data.user_id) {
      _currentUser = data;
      return data;
    }
    _currentUser = null;
    return null;
  } catch {
    _currentUser = null;
    return null;
  }
}

// STRIPPED

export interface PermissionTree {
  tree: Record<string, Record<string, string[]>>;
}

export interface NodePermission {
  node: string;
  direct_tuples: { relation: string; users: string[] }[];
  inherited_from: string | null;
}

export interface TupleRequest {
  user: string;
  relation: string;
  object: string;
}

export interface PermissionCheck {
  user: string;
  relation: string;
  object: string;
  allowed: boolean;
}

export async function fetchPermissionTree(): Promise<PermissionTree> {
  return apiGet('/api/v1/permissions/tree');
}

export async function addTuples(tuples: TupleRequest[]): Promise<any> {
  return apiPost('/api/v1/permissions/tuples', { action: 'add', tuples });
}

export async function deleteTuples(tuples: TupleRequest[]): Promise<any> {
  return apiPost('/api/v1/permissions/tuples', { action: 'delete', tuples });
}

export async function checkPermission(user: string, relation: string, object: string): Promise<PermissionCheck> {
  return apiPost('/api/v1/permissions/check', { user, relation, object });
}

export async function initOpenFga(): Promise<any> {
  return apiPost('/api/v1/admin/init-openfga');
}

// STRIPPED
export const USER_DISPLAY_NAMES: Record<string, string> = {
  '1': 'Pony',
  '2': '王艳军',
  '3': '郭旺盛',
  '4': '赵亚兰',
  '5': '彭湃',
  '6': '李杰杰',
};

export function resolveAuthorName(createdBy: string | null | undefined): string {
  if (!createdBy) return '未知作者';
  return USER_DISPLAY_NAMES[createdBy] || createdBy;
}

// STRIPPED

export interface ApiKeyItem {
  id: number;
  key_prefix: string;
  user_id: string;
  agent_id: string | null;
  key_type: string;
  scope: string[];
  is_active: boolean;
  description: string | null;
  expires_at: string | null;
  last_used_at: string | null;
  created_at: string;
}

export interface ApiKeyCreateResult {
  id: number;
  key: string;
  key_prefix: string;
  user_id: string;
  agent_id: string | null;
  key_type: string;
  scope: string[];
  expires_at: string | null;
}

export async function listApiKeys(): Promise<ApiKeyItem[]> {
  return apiGet('/api/v1/keys');
}

export async function createApiKey(data: {
  user_id: string;
  agent_id?: string;
  key_type?: string;
  scope?: string[];
  description?: string;
  expires_in_days?: number;
}): Promise<ApiKeyCreateResult> {
  return apiPost('/api/v1/keys', { ...data, key_type: data.key_type || 'agent', scope: data.scope || ['kb:read', 'kb:write'], expires_in_days: data.expires_in_days || 365 });
}

export async function revokeApiKey(keyId: number): Promise<any> {
  return apiPost(`/api/v1/keys/${keyId}/revoke`);
}

export async function deleteApiKey(keyId: number): Promise<any> {
  return apiDelete(`/api/v1/keys/${keyId}`);
}

export async function apiDelete(path: string): Promise<any> {
  const res = await fetch(`${API_BASE}${path}`, {
    method: 'DELETE',
    credentials: 'include',
  });
  if (!res.ok) {
    const detail = await res.json().catch(() => ({ detail: res.statusText }));
    throw new Error(detail.detail || `HTTP ${res.status}`);
  }
  return res.json();
}

// STRIPPED

export interface AuditLogItem {
  id: number;
  user_id: string;
  agent_id: string | null;
  api_key_prefix: string | null;
  channel: string | null;
  operation: string;
  target_type: string | null;
  target_id: string | null;
  source_ip: string | null;
  user_agent: string | null;
  success: boolean;
  error_code: string | null;
  error_message: string | null;
  details: Record<string, any> | null;
  created_at: string;
}

export interface AuditLogResponse {
  items: AuditLogItem[];
  next_cursor: string | null;
  total?: number;
}

export async function fetchAuditLogs(params?: {
  operation?: string;
  user_id?: string;
  target_type?: string;
  success?: boolean;
  limit?: number;
  cursor?: number;
}): Promise<AuditLogResponse> {
  const q = new URLSearchParams();
  if (params?.operation) q.set('operation', params.operation);
  if (params?.user_id) q.set('user_id', params.user_id);
  if (params?.target_type) q.set('target_type', params.target_type);
  if (params?.success !== undefined) q.set('success', String(params.success));
  if (params?.limit) q.set('limit', String(params.limit));
  if (params?.cursor) q.set('cursor', String(params.cursor));
  return apiGet(`/api/v1/admin/audit-logs?${q.toString()}`);
}
