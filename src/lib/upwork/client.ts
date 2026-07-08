/**
 * Minimal Upwork OAuth2 + GraphQL client.
 *
 * Upwork API reference: https://www.upwork.com/developer/documentation/graphql/api/docs/index.html
 * OAuth 2.0 authorization-code flow. You obtain a Client ID + Secret by creating
 * an app at https://www.upwork.com/developer — then this client handles the
 * authorize → token → refresh → query lifecycle.
 */

const AUTHORIZE_URL =
  "https://www.upwork.com/ab/account-security/oauth2/authorize";
const TOKEN_URL = "https://www.upwork.com/api/v3/oauth2/token";
const GRAPHQL_URL = "https://api.upwork.com/graphql";

export type TokenSet = {
  accessToken: string;
  refreshToken: string;
  expiresAt: Date;
};

export function getAuthorizationUrl(
  clientId: string,
  redirectUri: string,
  state: string,
) {
  const params = new URLSearchParams({
    response_type: "code",
    client_id: clientId,
    redirect_uri: redirectUri,
    state,
  });
  return `${AUTHORIZE_URL}?${params.toString()}`;
}

async function requestToken(body: URLSearchParams): Promise<TokenSet> {
  const res = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Upwork token request failed (${res.status}): ${text}`);
  }
  const json = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    expires_in: number;
  };
  return {
    accessToken: json.access_token,
    refreshToken: json.refresh_token,
    expiresAt: new Date(Date.now() + (json.expires_in - 60) * 1000),
  };
}

export function exchangeCodeForToken(opts: {
  clientId: string;
  clientSecret: string;
  code: string;
  redirectUri: string;
}) {
  return requestToken(
    new URLSearchParams({
      grant_type: "authorization_code",
      code: opts.code,
      redirect_uri: opts.redirectUri,
      client_id: opts.clientId,
      client_secret: opts.clientSecret,
    }),
  );
}

export function refreshAccessToken(opts: {
  clientId: string;
  clientSecret: string;
  refreshToken: string;
}) {
  return requestToken(
    new URLSearchParams({
      grant_type: "refresh_token",
      refresh_token: opts.refreshToken,
      client_id: opts.clientId,
      client_secret: opts.clientSecret,
    }),
  );
}

export async function graphqlRequest<T>(opts: {
  accessToken: string;
  organizationId?: string | null;
  query: string;
  variables?: Record<string, unknown>;
}): Promise<T> {
  const headers: Record<string, string> = {
    "Content-Type": "application/json",
    Authorization: `Bearer ${opts.accessToken}`,
  };
  if (opts.organizationId) headers["X-Upwork-API-TenantId"] = opts.organizationId;

  const res = await fetch(GRAPHQL_URL, {
    method: "POST",
    headers,
    body: JSON.stringify({ query: opts.query, variables: opts.variables }),
  });
  const json = (await res.json()) as { data?: T; errors?: unknown };
  if (json.errors)
    throw new Error(`Upwork GraphQL error: ${JSON.stringify(json.errors)}`);
  if (!json.data) throw new Error("Upwork GraphQL returned no data");
  return json.data;
}
