// Badgecord Network v12.20.91 — News announcement management (author/Moderator/Staff), Badgecord-only Preferences statuses and badge policy.
const FEATURES = ["badges", "nameBadges", "serverBadges", "featured"];
// Only entries explicitly marked Featured may be granted individually.
// Ordinary profile/name/server catalogue items use their category permission.
const BADGE_ACCESS_IDS = {
    badges: new Set(["youtube_creator", "badgecord_developer", "badgecord_partner", "badgecord_staff"]), // BADGECORD_STAFF_FEATURED_PROFILE_GRANT_V122066
    nameBadges: new Set([]),
    serverBadges: new Set([])
};
const BADGE_ACCESS_CATEGORIES = Object.keys(BADGE_ACCESS_IDS);
const PUBLIC_BADGE_ID_PATTERN = /^[a-z0-9_]{1,64}$/;
const PUBLIC_NAME_BADGE_IDS = new Set(["official", "system", "server", "verified_bot", "verified_app", "bot", "app", "beta", "ai", "op"]);
const PUBLIC_SERVER_BADGE_IDS = new Set(["internal_employee", "partnered_server", "verified_server", "public_server_boosted", "public_server", "community_server_boosted", "community_server", "server_owner", "im_new_here"]);
const DISCORD_API = "https://discord.com/api/v10";

const BADGE_POLICY_CATEGORIES = ["badges", "nameBadges", "serverBadges"]; // BADGECORD_MANAGE_BADGES_ACCESS_ENDPOINTS_V122079
const BADGE_POLICY_VARIANT_TO_GROUP = {"premium":"nitro","premium_tenure_1_month_v2":"nitro","premium_tenure_3_month_v2":"nitro","premium_tenure_6_month_v2":"nitro","premium_tenure_12_month_v2":"nitro","premium_tenure_24_month_v2":"nitro","premium_tenure_36_month_v2":"nitro","premium_tenure_60_month_v2":"nitro","premium_tenure_72_month_v2":"nitro","guild_booster_lvl1":"server_boost","guild_booster_lvl2":"server_boost","guild_booster_lvl3":"server_boost","guild_booster_lvl4":"server_boost","guild_booster_lvl5":"server_boost","guild_booster_lvl6":"server_boost","guild_booster_lvl7":"server_boost","guild_booster_lvl8":"server_boost","guild_booster_lvl9":"server_boost","account_age_badge_1":"account_age","account_age_badge_2":"account_age","account_age_badge_3":"account_age","account_age_badge_4":"account_age","account_age_badge_5":"account_age","account_age_badge_6":"account_age","account_age_badge_7":"account_age","account_age_badge_8":"account_age","account_age_badge_9":"account_age","account_age_badge_10":"account_age","game_time_1":"game_time","game_time_2":"game_time","game_time_3":"game_time","game_time_4":"game_time","game_time_5":"game_time","game_time_6":"game_time","game_time_7":"game_time","game_time_8":"game_time","game_time_9":"game_time","game_time_10":"game_time","game_diversity_1":"game_variety","game_diversity_2":"game_variety","game_diversity_3":"game_variety","game_diversity_4":"game_variety","game_diversity_5":"game_variety","game_diversity_6":"game_variety","game_diversity_7":"game_variety","game_diversity_8":"game_variety","game_diversity_9":"game_variety","game_diversity_10":"game_variety","streaming_badge_1":"streaming","streaming_badge_2":"streaming","streaming_badge_3":"streaming","streaming_badge_4":"streaming","streaming_badge_5":"streaming","streaming_badge_6":"streaming","streaming_badge_7":"streaming","streaming_badge_8":"streaming","streaming_badge_9":"streaming","streaming_badge_10":"streaming","gifting_badge_1":"gifting","gifting_badge_2":"gifting","gifting_badge_3":"gifting","gifting_badge_4":"gifting","gifting_badge_5":"gifting","gifting_badge_6":"gifting","quest_completed":"discord_quests","orb_profile_badge":"orbs","staff":"discord_staff","bug_hunter_level_1":"bug_hunter","bug_hunter_level_2":"bug_hunter","hypesquad_house_1":"hypesquad_house","hypesquad_house_2":"hypesquad_house","hypesquad_house_3":"hypesquad_house","hypesquad":"hypesquad_events","certified_moderator":"moderator_alumni","last_meadow_online":"last_meadow"}; // BADGECORD_BADGE_VARIANTS_SHARE_GROUP_ACCESS_POLICY_V122079
const BADGE_POLICY_STATES = new Set(["on", "off", "locked"]);

const CUSTOM_PROFILE_STATUS_VALUES = ["online", "idle", "dnd", "offline", "streaming", "mobile_online"];
const CUSTOM_PROFILE_STATUS_SET = new Set(CUSTOM_PROFILE_STATUS_VALUES);

async function ensureCustomProfileStatusTable(env) {
    const tableName = "badgecord_custom_profile_status";
    const legacyName = "badgecord_custom_profile_status_legacy_v122084";
    const schema = await env.DB.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?")
        .bind(tableName).first();
    if (!schema?.sql) {
        await env.DB.prepare(`CREATE TABLE IF NOT EXISTS ${tableName} (
            discord_user_id TEXT PRIMARY KEY NOT NULL,
            status TEXT NOT NULL CHECK(status IN ('online', 'idle', 'dnd', 'offline', 'streaming', 'mobile_online')),
            updated_at INTEGER NOT NULL DEFAULT 0
        )`).run();
        return;
    }
    const sql = String(schema.sql);
    const supportsAllStatuses = CUSTOM_PROFILE_STATUS_VALUES.every(value => sql.includes(`'${value}'`));
    if (supportsAllStatuses) return;

    // Migrate the v12.20.84 two-value constraint while retaining existing
    // Streaming/Mobile Online selections. D1 batch executes this sequence atomically.
    try {
        await env.DB.batch([
            env.DB.prepare(`DROP TABLE IF EXISTS ${legacyName}`),
            env.DB.prepare(`ALTER TABLE ${tableName} RENAME TO ${legacyName}`),
            env.DB.prepare(`CREATE TABLE ${tableName} (
                discord_user_id TEXT PRIMARY KEY NOT NULL,
                status TEXT NOT NULL CHECK(status IN ('online', 'idle', 'dnd', 'offline', 'streaming', 'mobile_online')),
                updated_at INTEGER NOT NULL DEFAULT 0
            )`),
            env.DB.prepare(`INSERT OR IGNORE INTO ${tableName}(discord_user_id, status, updated_at)
                SELECT discord_user_id, status, updated_at FROM ${legacyName}
                WHERE status IN ('streaming', 'mobile_online')`),
            env.DB.prepare(`DROP TABLE ${legacyName}`)
        ]);
    } catch (error) {
        // Another request may have completed the one-time migration concurrently.
        const refreshed = await env.DB.prepare("SELECT sql FROM sqlite_master WHERE type = 'table' AND name = ?")
            .bind(tableName).first();
        const refreshedSql = String(refreshed?.sql ?? "");
        if (!CUSTOM_PROFILE_STATUS_VALUES.every(value => refreshedSql.includes(`'${value}'`))) throw error;
    }
}

async function ensureAnnouncementsTable(env) {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS badgecord_announcements (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        title TEXT NOT NULL,
        body TEXT NOT NULL,
        attachments_json TEXT NOT NULL DEFAULT '[]',
        author_discord_user_id TEXT NOT NULL,
        author_name TEXT NOT NULL DEFAULT '',
        created_at INTEGER NOT NULL
    )`).run();
}

async function ensureBadgePolicyTables(env) {
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS badgecord_global_badge_access (
        category TEXT NOT NULL CHECK(category IN ('badges', 'nameBadges', 'serverBadges')),
        badge_id TEXT NOT NULL,
        enabled INTEGER NOT NULL DEFAULT 1 CHECK(enabled IN (0, 1)),
        updated_at INTEGER NOT NULL DEFAULT 0,
        updated_by TEXT NOT NULL DEFAULT '',
        PRIMARY KEY(category, badge_id)
    )`).run();
    await env.DB.prepare(`CREATE TABLE IF NOT EXISTS badgecord_member_badge_access (
        discord_user_id TEXT NOT NULL,
        category TEXT NOT NULL CHECK(category IN ('badges', 'nameBadges', 'serverBadges')),
        badge_id TEXT NOT NULL,
        state TEXT NOT NULL CHECK(state IN ('on', 'off', 'locked')),
        updated_at INTEGER NOT NULL DEFAULT 0,
        updated_by TEXT NOT NULL DEFAULT '',
        PRIMARY KEY(discord_user_id, category, badge_id)
    )`).run();
    await ensureCustomProfileStatusTable(env); // BADGECORD_CUSTOM_PROFILE_STATUS_TABLE_AUTO_MIGRATION_V122085
    await ensureAnnouncementsTable(env); // BADGECORD_ANNOUNCEMENTS_TABLE_AUTO_MIGRATION_V122090
}

function emptyBadgePolicySnapshot() {
    return {
        global: { badges: {}, nameBadges: {}, serverBadges: {} },
        member: { badges: {}, nameBadges: {}, serverBadges: {} }
    };
}

async function badgePolicySnapshot(discordUserId, env) {
    const snapshot = emptyBadgePolicySnapshot();
    const [globalRows, memberRows] = await Promise.all([
        env.DB.prepare("SELECT category, badge_id, enabled FROM badgecord_global_badge_access").all(),
        env.DB.prepare("SELECT category, badge_id, state FROM badgecord_member_badge_access WHERE discord_user_id = ?").bind(String(discordUserId)).all()
    ]);
    for (const row of globalRows.results || []) {
        if (BADGE_POLICY_CATEGORIES.includes(row.category) && PUBLIC_BADGE_ID_PATTERN.test(row.badge_id)) {
            snapshot.global[row.category][row.badge_id] = Number(row.enabled) === 1;
        }
    }
    for (const row of memberRows.results || []) {
        if (BADGE_POLICY_CATEGORIES.includes(row.category) && PUBLIC_BADGE_ID_PATTERN.test(row.badge_id) && BADGE_POLICY_STATES.has(row.state)) {
            snapshot.member[row.category][row.badge_id] = row.state;
        }
    }
    return snapshot;
}

async function globalBadgeAccessSnapshot(env) {
    const snapshot = { badges: {}, nameBadges: {}, serverBadges: {} };
    const { results } = await env.DB.prepare("SELECT category, badge_id, enabled FROM badgecord_global_badge_access").all();
    for (const row of results || []) {
        if (BADGE_POLICY_CATEGORIES.includes(row.category) && PUBLIC_BADGE_ID_PATTERN.test(row.badge_id)) {
            snapshot[row.category][row.badge_id] = Number(row.enabled) === 1;
        }
    }
    return snapshot;
}

function badgePolicyKey(category, badgeId) {
    return category === "badges" ? (BADGE_POLICY_VARIANT_TO_GROUP[badgeId] || badgeId) : badgeId;
}

function badgeMemberPolicyState(snapshot, category, badgeId) {
    return snapshot?.member?.[category]?.[badgePolicyKey(category, badgeId)];
}

function badgeAllowedByPolicy(snapshot, category, badgeId) { // BADGECORD_BADGE_VARIANTS_SHARE_GROUP_ACCESS_POLICY_V122079
    if (!snapshot || !BADGE_POLICY_CATEGORIES.includes(category)) return true;
    const policyKey = badgePolicyKey(category, badgeId);
    if (snapshot.global?.[category]?.[policyKey] === false) return false;
    const memberState = badgeMemberPolicyState(snapshot, category, badgeId);
    return memberState !== "off" && memberState !== "locked";
}


function json(data, status = 200, headers = {}) {
    return new Response(JSON.stringify(data), {
        status,
        headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers }
    });
}
function html(body, status = 200, headers = {}) {
    return new Response(body, { status, headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", ...headers } });
}
function randomToken(bytes = 32) {
    const raw = crypto.getRandomValues(new Uint8Array(bytes));
    return [...raw].map(value => value.toString(16).padStart(2, "0")).join("");
}
async function sha256(value) {
    const data = new TextEncoder().encode(value);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return [...new Uint8Array(digest)].map(value => value.toString(16).padStart(2, "0")).join("");
}
function allowedOrigins(env) {
    return String(env.APP_ORIGIN || "https://discord.com").split(",").map(value => value.trim()).filter(Boolean);
}
function isTrustedDiscordOrigin(origin, env) {
    if (!origin || origin === "null") return true;
    if (allowedOrigins(env).includes(origin)) return true;
    try {
        const parsed = new URL(origin);
        if (parsed.protocol !== "https:") return false;
        const host = parsed.hostname.toLowerCase();
        return host === "discord.com" || host.endsWith(".discord.com")
            || host === "discordapp.com" || host.endsWith(".discordapp.com");
    } catch {
        return false;
    }
}
function corsHeaders(request, env) {
    const origin = request.headers.get("Origin") || "";
    if (!origin) return { "Vary": "Origin" };
    if (!isTrustedDiscordOrigin(origin, env)) return { "Vary": "Origin" };
    return {
        // The plugin does not use cookies; authentication uses an explicit
        // Bearer token. Echoing the requesting Discord origin supports Stable,
        // PTB and Canary without enabling credentialed cross-origin requests.
        "Access-Control-Allow-Origin": origin === "null" ? "*" : origin,
        "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
        "Access-Control-Allow-Headers": "Authorization,Content-Type",
        "Access-Control-Max-Age": "86400",
        "Vary": "Origin"
    };
}
function withCors(response, request, env) {
    const headers = new Headers(response.headers);
    for (const [key, value] of Object.entries(corsHeaders(request, env))) headers.set(key, value);
    return new Response(response.body, { status: response.status, headers });
}
function originAllowed(request, env) {
    return isTrustedDiscordOrigin(request.headers.get("Origin") || "", env);
}
async function bodyJson(request) {
    try { return await request.json(); } catch { return null; }
}

async function getSession(request, env) {
    const header = request.headers.get("Authorization") || "";
    const token = header.startsWith("Bearer ") ? header.slice(7).trim() : "";
    if (!token) return null;
    const hash = await sha256(token);
    const now = Math.floor(Date.now() / 1000);
    return await env.DB.prepare(`SELECT s.discord_user_id, u.username, u.global_name, u.avatar_hash,
            u.is_staff, u.is_moderator, u.staff_badge_enabled, u.staff_badge_visibility_set, u.connected_at, u.is_suspended,
            u.timeout_until, u.restriction_reason, u.restriction_updated_at, u.restriction_updated_by
        FROM sessions s JOIN users u ON u.discord_user_id = s.discord_user_id
        WHERE s.token_hash = ? AND s.expires_at > ?`).bind(hash, now).first();
}
function isAccountRestricted(user, now = Math.floor(Date.now() / 1000)) {
    if (!user) return false;
    return Number(user.is_suspended) === 1
        || (user.timeout_until !== null && user.timeout_until !== undefined && Number(user.timeout_until) > now);
}
function roleFor(user, env) {
    if (!user) return "user";
    if (String(user.discord_user_id) === String(env.OWNER_DISCORD_USER_ID || "")) return "owner";
    if (Number(user.is_staff) === 1) return "staff";
    return Number(user.is_moderator) === 1 ? "moderator" : "user";
}
// BADGECORD_NEWS_ANNOUNCEMENT_MANAGE_PERMISSION_V122091
// Server-side rule: the author may manage their own announcement; Moderators, Staff and the Owner may manage any.
function canManageAnnouncement(user, role, authorDiscordUserId) {
    if (!user) return false;
    if (role === "owner" || role === "staff" || role === "moderator") return true;
    const author = String(authorDiscordUserId || "");
    return author !== "" && author === String(user.discord_user_id || "");
}
async function featuresFor(user, env) {
    // Staff and Owner are always entitled to all four Badgecord feature groups.
    // This also repairs older Staff records whose feature rows predate the v12.20.11 grant.
    if (roleFor(user, env) === "owner" || roleFor(user, env) === "staff") return { badges: true, nameBadges: true, serverBadges: true, featured: true };
    // Moderators keep the three standard categories granted to registered members.
    // Featured remains separate and is still controlled by Staff/Owner.
    if (roleFor(user, env) === "moderator") return { badges: true, nameBadges: true, serverBadges: true, featured: false }; // BADGECORD_MODERATOR_STANDARD_FEATURES_ENABLED_V122057
    // Standard features default to enabled for every normal Network account.
    // user_set distinguishes an intentional user choice from legacy false rows
    // created by older versions before explicit preference tracking existed.
    for (const feature of ["badges", "nameBadges", "serverBadges"]) {
        await env.DB.prepare(`INSERT INTO user_features(discord_user_id, feature, enabled, user_set)
            VALUES(?, ?, 1, 0)
            ON CONFLICT(discord_user_id, feature) DO UPDATE SET enabled=1
            WHERE user_features.user_set = 0 AND user_features.enabled = 0`)
            .bind(user.discord_user_id, feature).run();
    }
    const rows = await env.DB.prepare("SELECT feature, enabled FROM user_features WHERE discord_user_id = ?").bind(user.discord_user_id).all();
    const features = { badges: true, nameBadges: true, serverBadges: true, featured: false };
    for (const row of rows.results || []) if (FEATURES.includes(row.feature)) features[row.feature] = Number(row.enabled) === 1;
    return features;
}
function avatarUrl(user) {
    return user.avatar_hash ? `https://cdn.discordapp.com/avatars/${user.discord_user_id}/${user.avatar_hash}.png?size=64` : null;
}
async function badgeAccessFor(user, env) {
    // An absent selection is an empty Featured allow-list, never an implicit
    // grant to every current or future Featured badge.
    const access = { badges: [], nameBadges: [], serverBadges: [] };
    const grants = await env.DB.prepare("SELECT category, badge_id FROM user_badge_access WHERE discord_user_id = ?")
        .bind(user.discord_user_id).all();
    for (const row of grants.results || []) {
        // Migrate the legacy Content Creator grant from Name Badges
        // to Badges > Featured, so existing individual unlocks are preserved.
        if (row.category === "nameBadges" && row.badge_id === "youtube_creator") {
            await env.DB.prepare("INSERT INTO user_badge_access_config(discord_user_id, category, configured) VALUES(?, 'badges', 1) ON CONFLICT(discord_user_id, category) DO UPDATE SET configured=1")
                .bind(user.discord_user_id).run();
            await env.DB.prepare("INSERT OR IGNORE INTO user_badge_access(discord_user_id, category, badge_id) VALUES(?, 'badges', 'youtube_creator')")
                .bind(user.discord_user_id).run();
            await env.DB.prepare("DELETE FROM user_badge_access WHERE discord_user_id = ? AND category = 'nameBadges' AND badge_id = 'youtube_creator'")
                .bind(user.discord_user_id).run();
            access.badges.push("youtube_creator");
            continue;
        }
        // Migrate the legacy Badgecord Staff grant from Name Badges to
        // Badges > Featured without revoking existing Staff access.
        if (row.category === "nameBadges" && row.badge_id === "badgecord_staff") {
            await env.DB.prepare("INSERT INTO user_badge_access_config(discord_user_id, category, configured) VALUES(?, 'badges', 1) ON CONFLICT(discord_user_id, category) DO UPDATE SET configured=1")
                .bind(user.discord_user_id).run();
            await env.DB.prepare("INSERT OR IGNORE INTO user_badge_access(discord_user_id, category, badge_id) VALUES(?, 'badges', 'badgecord_staff')")
                .bind(user.discord_user_id).run();
            await env.DB.prepare("DELETE FROM user_badge_access WHERE discord_user_id = ? AND category = 'nameBadges' AND badge_id = 'badgecord_staff'")
                .bind(user.discord_user_id).run();
            access.badges.push("badgecord_staff");
            continue;
        }
        if (BADGE_POLICY_CATEGORIES.includes(row.category) && PUBLIC_BADGE_ID_PATTERN.test(row.badge_id)) access[row.category].push(row.badge_id);
    }
    // Owner has every currently registered Featured entry. Staff receives only
    // the automatic Staff badge plus explicitly granted Featured entries.
    if (roleFor(user, env) === "owner") {
        for (const [category, ids] of Object.entries(BADGE_ACCESS_IDS)) {
            for (const id of ids) if (!access[category].includes(id)) access[category].push(id);
        }
        if (!access.badges.includes("badgecord_moderator")) access.badges.push("badgecord_moderator");
    }
    // Staff and Owner receive the Badgecord Staff Featured Profile Badge.
    // Removing a member from Staff removes this implicit entitlement.
    if (roleFor(user, env) === "staff" || roleFor(user, env) === "owner") {
        if (!access.badges.includes("badgecord_staff")) access.badges.push("badgecord_staff");
    }
    if (roleFor(user, env) === "moderator" && !access.badges.includes("badgecord_moderator")) {
        access.badges.push("badgecord_moderator");
    }
    return access;
}

async function userDto(user, env) {
    return {
        discordUserId: user.discord_user_id,
        username: user.username,
        globalName: user.global_name || null,
        avatarUrl: avatarUrl(user),
        role: roleFor(user, env),
        features: await featuresFor(user, env),
        badgeAccess: await badgeAccessFor(user, env),
        badgePolicy: await badgePolicySnapshot(user.discord_user_id, env),
        // Badgecord Staff status automatically includes its local Staff mark.
        staffBadgeEnabled: Number(user.staff_badge_visibility_set) === 1
            ? Number(user.staff_badge_enabled) === 1
            : (roleFor(user, env) === "staff" || roleFor(user, env) === "owner" || Number(user.staff_badge_enabled) === 1),
        warningCount: Number((await env.DB.prepare("SELECT COUNT(*) AS count FROM moderation_warnings WHERE target_discord_user_id = ? AND cleared_at IS NULL").bind(user.discord_user_id).first())?.count || 0), // BADGECORD_ACTIVE_WARNING_COUNT_ONLY_V122035
        name: user.global_name || user.username,
        connectedAt: user.connected_at == null ? null : Number(user.connected_at),
        isSuspended: Number(user.is_suspended) === 1,
        timeoutUntil: user.timeout_until == null ? null : Number(user.timeout_until),
        restrictionReason: user.restriction_reason || null
    };
}
async function requireOwner(request, env) {
    const user = await getSession(request, env);
    return user && roleFor(user, env) === "owner" ? user : null;
}
async function oauthStart(request, env) {
    if (!env.DISCORD_CLIENT_ID || !env.DISCORD_REDIRECT_URI || !env.DISCORD_CLIENT_SECRET) return json({ error: "Network OAuth is not configured on the server." }, 503);
    const requestUrl = new URL(request.url);
    const flowId = requestUrl.searchParams.get("flow") || "";
    const proof = requestUrl.searchParams.get("proof") || "";
    const now = Math.floor(Date.now() / 1000);
    const expires = now + 600;
    let browserFlow = null;

    if (flowId || proof) {
        if (!/^[a-f0-9]{48}$/.test(flowId) || !/^[a-f0-9]{64}$/.test(proof)) {
            return html("<h2>Badgecord sign-in failed</h2><p>The sign-in request is invalid. Return to Badgecord and try again.</p>", 400);
        }
        browserFlow = await env.DB.prepare(`SELECT flow_id FROM oauth_browser_flows
            WHERE flow_id = ? AND poll_secret_hash = ? AND expires_at > ? AND discord_user_id IS NULL`)
            .bind(flowId, await sha256(proof), now).first();
        if (!browserFlow) return html("<h2>Badgecord sign-in expired</h2><p>Return to Badgecord and click Connect again.</p>", 400);
    }

    const state = randomToken(32);
    await env.DB.prepare("INSERT INTO oauth_states(state, expires_at) VALUES(?, ?)").bind(state, expires).run();
    if (browserFlow) {
        await env.DB.prepare("UPDATE oauth_browser_flows SET oauth_state = ? WHERE flow_id = ? AND expires_at > ?")
            .bind(state, browserFlow.flow_id, now).run();
    }

    const url = new URL("https://discord.com/oauth2/authorize");
    url.searchParams.set("client_id", env.DISCORD_CLIENT_ID);
    url.searchParams.set("response_type", "code");
    url.searchParams.set("redirect_uri", env.DISCORD_REDIRECT_URI);
    url.searchParams.set("scope", "identify");
    url.searchParams.set("state", state);
    return Response.redirect(url.toString(), 302);
}
async function oauthCallback(request, env) {
    const url = new URL(request.url);
    const code = url.searchParams.get("code") || "";
    const state = url.searchParams.get("state") || "";
    const issuer = url.searchParams.get("iss") || "";
    if (issuer !== "https://discord.com") return html("<h2>Badgecord sign-in failed</h2><p>Unexpected OAuth issuer.</p>", 400);
    if (!code || !state) return html("<h2>Badgecord sign-in failed</h2><p>Missing authorization code or state.</p>", 400);
    const now = Math.floor(Date.now() / 1000);
    const stateRow = await env.DB.prepare("SELECT state FROM oauth_states WHERE state = ? AND expires_at > ?").bind(state, now).first();
    const browserFlow = await env.DB.prepare("SELECT flow_id FROM oauth_browser_flows WHERE oauth_state = ? AND expires_at > ? AND discord_user_id IS NULL")
        .bind(state, now).first();
    await env.DB.prepare("DELETE FROM oauth_states WHERE state = ?").bind(state).run();
    if (!stateRow) return html("<h2>Badgecord sign-in expired</h2><p>Close this window and connect again.</p>", 400);

    const tokenResponse = await fetch(`${DISCORD_API.replace('/api/v10','')}/api/oauth2/token`, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            client_id: env.DISCORD_CLIENT_ID,
            client_secret: env.DISCORD_CLIENT_SECRET,
            grant_type: "authorization_code",
            code,
            redirect_uri: env.DISCORD_REDIRECT_URI
        })
    });
    if (!tokenResponse.ok) return html("<h2>Badgecord sign-in failed</h2><p>Discord token exchange was rejected.</p>", 502);
    const token = await tokenResponse.json();
    const profileResponse = await fetch(`${DISCORD_API}/users/@me`, { headers: { Authorization: `Bearer ${token.access_token}` } });
    if (!profileResponse.ok) return html("<h2>Badgecord sign-in failed</h2><p>Could not read your Discord account.</p>", 502);
    const profile = await profileResponse.json();
    const timestamp = Math.floor(Date.now() / 1000);
    const existingAccount = await env.DB.prepare("SELECT discord_user_id FROM users WHERE discord_user_id = ?")
        .bind(String(profile.id)).first();
    await env.DB.prepare(`INSERT INTO users(discord_user_id, username, global_name, avatar_hash, is_staff, staff_badge_enabled, connected_at, updated_at)
        VALUES(?, ?, ?, ?, 0, 0, ?, ?)
        ON CONFLICT(discord_user_id) DO UPDATE SET username=excluded.username, global_name=excluded.global_name, avatar_hash=excluded.avatar_hash, updated_at=excluded.updated_at`)
        .bind(String(profile.id), String(profile.username || "Discord User"), profile.global_name || null, profile.avatar || null, timestamp, timestamp).run();

    // Every Network account receives standard features by default. Legacy rows
    // marked user_set=0 are repaired; an explicit user-set OFF choice is kept.
    for (const feature of ["badges", "nameBadges", "serverBadges"]) {
        await env.DB.prepare(`INSERT INTO user_features(discord_user_id, feature, enabled, user_set)
            VALUES(?, ?, 1, 0)
            ON CONFLICT(discord_user_id, feature) DO UPDATE SET enabled=1
            WHERE user_features.user_set = 0 AND user_features.enabled = 0`)
            .bind(String(profile.id), feature).run();
    }

    const isOwner = String(profile.id) === String(env.OWNER_DISCORD_USER_ID || "");
    // Grant the Owner's initial Staff badge once, but never overwrite a later
    // deliberate off-switch when the Owner reconnects to the Network.
    if (isOwner && !existingAccount) {
        await env.DB.prepare("UPDATE users SET staff_badge_enabled = 1 WHERE discord_user_id = ?")
            .bind(String(profile.id)).run();
    }
    if (browserFlow) {
        const updated = await env.DB.prepare(`UPDATE oauth_browser_flows SET discord_user_id = ?, oauth_state = NULL
            WHERE flow_id = ? AND oauth_state = ? AND expires_at > ? AND discord_user_id IS NULL`)
            .bind(String(profile.id), browserFlow.flow_id, state, timestamp).run();
        if (Number(updated?.meta?.changes ?? 0) !== 1) {
            return html("<h2>Badgecord sign-in expired</h2><p>Return to Badgecord and click Connect again.</p>", 400);
        }
        return html(`<!doctype html><meta charset="utf-8"><meta name="referrer" content="no-referrer"><title>Badgecord Connected</title><body style="background:#202127;color:#fff;font:16px sans-serif;text-align:center;padding:40px"><h2>Discord connected</h2><p>You can close this browser tab and return to Badgecord.</p></body>`);
    }

    // Legacy popup hand-off remains available for older Badgecord clients.
    const ticket = randomToken(32);
    await env.DB.prepare("INSERT INTO oauth_tickets(ticket_hash, discord_user_id, expires_at) VALUES(?, ?, ?)")
        .bind(await sha256(ticket), String(profile.id), timestamp + 120).run();
    const appOrigin = allowedOrigins(env)[0] || "https://discord.com";
    const safeOrigin = JSON.stringify(appOrigin);
    const safeTicket = JSON.stringify(ticket);
    return html(`<!doctype html><meta charset="utf-8"><title>Badgecord Connected</title><body style="background:#202127;color:#fff;font:16px sans-serif;text-align:center;padding:40px"><h2>Discord connected</h2><p>You can close this window.</p><script>
      (function(){ const data={type:"badgecord:oauth-complete",ticket:${safeTicket}}; if(window.opener){window.opener.postMessage(data,${safeOrigin});setTimeout(()=>window.close(),350);} })();
    </script></body>`);
}
async function exchangeTicket(request, env) {
    const body = await bodyJson(request);
    const ticket = typeof body?.ticket === "string" ? body.ticket : "";
    if (ticket.length < 32) return json({ error: "Invalid OAuth ticket." }, 400);
    const hash = await sha256(ticket);
    const now = Math.floor(Date.now() / 1000);
    const row = await env.DB.prepare("SELECT discord_user_id FROM oauth_tickets WHERE ticket_hash = ? AND expires_at > ?").bind(hash, now).first();
    await env.DB.prepare("DELETE FROM oauth_tickets WHERE ticket_hash = ?").bind(hash).run();
    if (!row) return json({ error: "OAuth ticket expired or already used." }, 401);
    const sessionToken = randomToken(48);
    const ttl = Math.max(3600, Math.min(2592000, Number(env.SESSION_TTL_SECONDS || 604800)));
    await env.DB.prepare("INSERT INTO sessions(token_hash, discord_user_id, expires_at, created_at) VALUES(?, ?, ?, ?)")
        .bind(await sha256(sessionToken), row.discord_user_id, now + ttl, now).run();
    return json({ token: sessionToken, expiresAt: now + ttl });
}
async function createBrowserAuthFlow(request, env) {
    if (!originAllowed(request, env)) return json({ error: "Origin is not allowed to start Badgecord sign-in." }, 403);
    if (!env.DISCORD_CLIENT_ID || !env.DISCORD_REDIRECT_URI || !env.DISCORD_CLIENT_SECRET) {
        return json({ error: "Network OAuth is not configured on the server." }, 503);
    }

    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare("DELETE FROM oauth_browser_flows WHERE expires_at <= ?").bind(now).run();
    await env.DB.prepare("DELETE FROM oauth_states WHERE expires_at <= ?").bind(now).run();

    const flowId = randomToken(24);
    const pollSecret = randomToken(32);
    const expiresAt = now + 600;
    await env.DB.prepare(`INSERT INTO oauth_browser_flows(flow_id, poll_secret_hash, expires_at, created_at)
        VALUES(?, ?, ?, ?)`)
        .bind(flowId, await sha256(pollSecret), expiresAt, now).run();

    const authUrl = new URL("/auth/discord/start", env.DISCORD_REDIRECT_URI);
    authUrl.searchParams.set("flow", flowId);
    authUrl.searchParams.set("proof", pollSecret);
    return json({ flowId, pollSecret, authUrl: authUrl.toString(), expiresAt });
}

async function pollBrowserAuthFlow(request, env) {
    if (!originAllowed(request, env)) return json({ error: "Origin is not allowed to poll Badgecord sign-in." }, 403);
    const body = await bodyJson(request);
    const flowId = typeof body?.flowId === "string" ? body.flowId : "";
    const pollSecret = typeof body?.pollSecret === "string" ? body.pollSecret : "";
    if (!/^[a-f0-9]{48}$/.test(flowId) || !/^[a-f0-9]{64}$/.test(pollSecret)) {
        return json({ error: "Invalid Badgecord sign-in request." }, 400);
    }

    const now = Math.floor(Date.now() / 1000);
    const secretHash = await sha256(pollSecret);
    const flow = await env.DB.prepare(`SELECT discord_user_id FROM oauth_browser_flows
        WHERE flow_id = ? AND poll_secret_hash = ? AND expires_at > ?`)
        .bind(flowId, secretHash, now).first();
    if (!flow) return json({ error: "Badgecord sign-in expired or was already completed." }, 401);
    if (!flow.discord_user_id) return json({ status: "pending" });

    // Delete-and-return makes the hand-off single-use, even if multiple polls
    // race; only the request that consumes the row can mint a session token.
    const consumed = await env.DB.prepare(`DELETE FROM oauth_browser_flows
        WHERE flow_id = ? AND poll_secret_hash = ? AND expires_at > ? AND discord_user_id IS NOT NULL
        RETURNING discord_user_id`)
        .bind(flowId, secretHash, now).first();
    if (!consumed) return json({ error: "Badgecord sign-in was already completed." }, 409);

    const sessionToken = randomToken(48);
    const ttl = Math.max(3600, Math.min(2592000, Number(env.SESSION_TTL_SECONDS || 604800)));
    await env.DB.prepare("INSERT INTO sessions(token_hash, discord_user_id, expires_at, created_at) VALUES(?, ?, ?, ?)")
        .bind(await sha256(sessionToken), consumed.discord_user_id, now + ttl, now).run();
    return json({ status: "completed", token: sessionToken, expiresAt: now + ttl });
}

async function publicStaff(env) {
    const ownerId = String(env.OWNER_DISCORD_USER_ID || "");
    const { results } = await env.DB.prepare(`SELECT u.discord_user_id, u.username, u.global_name, u.avatar_hash, u.staff_badge_enabled, u.staff_badge_visibility_set, u.is_staff,
            CASE WHEN u.staff_badge_visibility_set = 1 THEN u.staff_badge_enabled WHEN u.is_staff = 1 OR u.discord_user_id = ? THEN 1 ELSE COALESCE(u.staff_badge_enabled, 0) END AS staff_badge_visible,
            CASE WHEN u.is_staff = 1 OR u.discord_user_id = ? THEN 1 ELSE COALESCE(badges_feature.enabled, 0) END AS badges_enabled,
            CASE WHEN u.is_staff = 1 OR u.discord_user_id = ? THEN 1 ELSE COALESCE(featured_feature.enabled, 0) END AS featured_enabled
        FROM users u
        LEFT JOIN user_features badges_feature ON badges_feature.discord_user_id = u.discord_user_id AND badges_feature.feature = 'badges'
        LEFT JOIN user_features featured_feature ON featured_feature.discord_user_id = u.discord_user_id AND featured_feature.feature = 'featured'
        WHERE (u.is_staff = 1 OR u.discord_user_id = ?)
            AND COALESCE(u.is_suspended, 0) = 0
            AND (u.timeout_until IS NULL OR u.timeout_until <= ?)
        ORDER BY CASE WHEN u.discord_user_id = ? THEN 0 ELSE 1 END, u.username COLLATE NOCASE`)
        .bind(ownerId, ownerId, ownerId, ownerId, ownerId, Math.floor(Date.now() / 1000)).all();
    const candidates = (results || []).filter(user => Number(user.staff_badge_visible) === 1
        && Number(user.badges_enabled) === 1 && Number(user.featured_enabled) === 1);
    const visible = [];
    for (const user of candidates) {
        const access = await badgeAccessFor(user, env);
        const policy = await badgePolicySnapshot(user.discord_user_id, env);
        if (badgeAllowedByPolicy(policy, "badges", "badgecord_staff")
            && (user.discord_user_id === ownerId || access.badges.includes("badgecord_staff"))) visible.push(user);
    }
    return json({ members: visible.map(user => ({
            discordUserId: user.discord_user_id,
            username: user.username,
            globalName: user.global_name || null,
            avatarUrl: avatarUrl(user),
            staffBadgeEnabled: Number(user.staff_badge_visible) === 1,
            badgesEnabled: Number(user.badges_enabled) === 1,
            nameBadgesEnabled: Number(user.badges_enabled) === 1, // legacy client compatibility
            featuredEnabled: Number(user.featured_enabled) === 1
        }))
    }, 200, { "Cache-Control": "no-store, max-age=0" });
}
function parsePublicBadgeIdArray(value, fieldName) {
    if (!Array.isArray(value) || value.length > 100) {
        throw new Error(`Invalid ${fieldName}. Expected an array with at most 100 badge IDs.`);
    }
    const ids = [];
    for (const id of value) {
        if (typeof id !== "string" || !PUBLIC_BADGE_ID_PATTERN.test(id)) {
            throw new Error(`Invalid badge ID in ${fieldName}.`);
        }
        if (!ids.includes(id)) ids.push(id);
    }
    return ids;
}

function parseStoredBadgeIds(value) {
    try {
        const parsed = JSON.parse(String(value || "[]"));
        if (!Array.isArray(parsed)) return [];
        return [...new Set(parsed.filter(id => typeof id === "string" && PUBLIC_BADGE_ID_PATTERN.test(id)))];
    } catch {
        return [];
    }
}

async function updateMyPublicDecorations(request, env, user) { // BADGECORD_PUBLIC_DECORATIONS_DEFAULT_STANDARD_FEATURES_V122048
    const body = await bodyJson(request);
    if (!body || typeof body !== "object" || Array.isArray(body)) {
        return json({ error: "Invalid public badge selection." }, 400);
    }

    let requestedProfile;
    let requestedNames;
    let requestedServers;
    try {
        requestedProfile = parsePublicBadgeIdArray(body.profileBadgeIds, "profileBadgeIds");
        requestedNames = parsePublicBadgeIdArray(body.nameBadgeIds, "nameBadgeIds");
        requestedServers = parsePublicBadgeIdArray(body.serverBadgeIds, "serverBadgeIds");
    } catch (error) {
        return json({ error: error instanceof Error ? error.message : "Invalid badge selection." }, 400);
    }

    const features = await featuresFor(user, env);
    const access = await badgeAccessFor(user, env);
    const badgePolicy = await badgePolicySnapshot(user.discord_user_id, env);
    const role = roleFor(user, env);
    const staffBadgeVisible = Number(user.staff_badge_visibility_set) === 1
        ? Number(user.staff_badge_enabled) === 1
        : (role === "owner" || role === "staff" || Number(user.staff_badge_enabled) === 1);
    const profileBadgeIds = requestedProfile.filter(id => {
        if (!badgeAllowedByPolicy(badgePolicy, "badges", id)) return false;
        if (id === "badgecord_moderator") return role === "moderator" || role === "owner";
        if (id === "badgecord_staff") return staffBadgeVisible && (role === "owner" || role === "staff")
            && features.badges && features.featured && access.badges.includes(id);
        // Individually granted Featured profile badges require the normal Badges
        // category and the Featured master permission. Granting Partner below enables
        // Featured for the recipient so the award is immediately usable.
        if (BADGE_ACCESS_IDS.badges.has(id)) return features.badges && features.featured && access.badges.includes(id); // BADGECORD_FEATURED_PARTNER_ACCESS_GATE_V122074
        return PUBLIC_BADGE_ID_PATTERN.test(id) && (features.badges || badgeMemberPolicyState(badgePolicy, "badges", id) === "on"); // BADGECORD_MEMBER_ON_OVERRIDES_CATEGORY_FEATURE_V122079
    });
    // Role-bound profile badges are auto-published from server-controlled state.
    if (role === "moderator" && badgeAllowedByPolicy(badgePolicy, "badges", "badgecord_moderator") && !profileBadgeIds.includes("badgecord_moderator")) profileBadgeIds.push("badgecord_moderator");
    if (staffBadgeVisible && badgeAllowedByPolicy(badgePolicy, "badges", "badgecord_staff") && (role === "owner" || role === "staff") && features.badges && features.featured
        && access.badges.includes("badgecord_staff") && !profileBadgeIds.includes("badgecord_staff")) {
        profileBadgeIds.push("badgecord_staff");
    }
    const nameBadgeIds = requestedNames.filter(id => {
        if (!PUBLIC_NAME_BADGE_IDS.has(id) || !badgeAllowedByPolicy(badgePolicy, "nameBadges", id)) return false;
        if (BADGE_ACCESS_IDS.nameBadges.has(id)) return access.nameBadges.includes(id);
        return features.nameBadges || badgeMemberPolicyState(badgePolicy, "nameBadges", id) === "on"; // BADGECORD_MEMBER_ON_OVERRIDES_CATEGORY_FEATURE_V122079
    });
    const serverBadgeIds = requestedServers.filter(id => PUBLIC_SERVER_BADGE_IDS.has(id) && badgeAllowedByPolicy(badgePolicy, "serverBadges", id)
        && (BADGE_ACCESS_IDS.serverBadges.has(id) ? access.serverBadges.includes(id) : (features.serverBadges || badgeMemberPolicyState(badgePolicy, "serverBadges", id) === "on"))); // BADGECORD_MEMBER_ON_OVERRIDES_CATEGORY_FEATURE_V122079

    const now = Math.floor(Date.now() / 1000);
    await env.DB.prepare(`INSERT INTO user_public_decorations(
        discord_user_id, profile_badge_ids, name_badge_ids, server_badge_ids, updated_at
    ) VALUES(?, ?, ?, ?, ?)
    ON CONFLICT(discord_user_id) DO UPDATE SET
        profile_badge_ids=excluded.profile_badge_ids,
        name_badge_ids=excluded.name_badge_ids,
        server_badge_ids=excluded.server_badge_ids,
        updated_at=excluded.updated_at`)
        .bind(user.discord_user_id, JSON.stringify(profileBadgeIds), JSON.stringify(nameBadgeIds), JSON.stringify(serverBadgeIds), now).run();

    return json({ ok: true, decorations: { profileBadgeIds, nameBadgeIds, serverBadgeIds }, updatedAt: now });
}

async function publicDecorations(env) { // BADGECORD_PUBLIC_DECORATIONS_PUBLIC_DIRECTORY_V122048 BADGECORD_SUSPENSION_MARKER_ONLY_V122057 BADGECORD_PUBLIC_DECORATIONS_NO_VIEWER_SESSION_V122060
    const now = Math.floor(Date.now() / 1000);
    // LEFT JOIN also includes Staff/Owner users who have not published a
    // personal selection yet; they still receive the automatic Staff badge.
    const { results } = await env.DB.prepare(`SELECT u.discord_user_id,
            COALESCE(d.profile_badge_ids, '[]') AS profile_badge_ids,
            COALESCE(d.name_badge_ids, '[]') AS name_badge_ids,
            COALESCE(d.server_badge_ids, '[]') AS server_badge_ids,
            COALESCE(cs.status, '') AS custom_status,
            u.is_staff, u.is_moderator, u.staff_badge_enabled, u.staff_badge_visibility_set,
            CASE WHEN u.staff_badge_visibility_set = 1 THEN u.staff_badge_enabled WHEN u.is_staff = 1 THEN 1 ELSE COALESCE(u.staff_badge_enabled, 0) END AS staff_badge_visible,
            u.is_suspended, u.timeout_until
        FROM users u
        LEFT JOIN user_public_decorations d ON d.discord_user_id = u.discord_user_id
        LEFT JOIN badgecord_custom_profile_status cs ON cs.discord_user_id = u.discord_user_id
        WHERE COALESCE(u.is_suspended, 0) = 1
            OR (u.timeout_until IS NULL OR u.timeout_until <= ?)`)
        .bind(now).all();

    const members = [];
    for (const entry of results || []) {
        if (Number(entry.is_suspended) === 1) {
            // Publish only the reserved system marker; do not expose prior equipped badges.
            members.push({ discordUserId: entry.discord_user_id, profileBadgeIds: [], nameBadgeIds: [], serverBadgeIds: [], isSuspended: true });
            continue;
        }
        const features = await featuresFor(entry, env);
        const access = await badgeAccessFor(entry, env);
        const badgePolicy = await badgePolicySnapshot(entry.discord_user_id, env);
        const role = roleFor(entry, env);
        const staffBadgeVisible = Number(entry.staff_badge_visible) === 1;
        const profileBadgeIds = parseStoredBadgeIds(entry.profile_badge_ids).filter(id => {
            if (!badgeAllowedByPolicy(badgePolicy, "badges", id)) return false;
            if (id === "badgecord_moderator") return role === "moderator" || role === "owner";
            if (id === "badgecord_staff") return staffBadgeVisible && (role === "owner" || role === "staff")
                && features.badges && features.featured && access.badges.includes(id);
            if (BADGE_ACCESS_IDS.badges.has(id)) return features.badges && features.featured && access.badges.includes(id); // BADGECORD_FEATURED_PARTNER_PUBLIC_FILTER_V122074
            return features.badges || badgeMemberPolicyState(badgePolicy, "badges", id) === "on";
        });
        if (role === "moderator" && badgeAllowedByPolicy(badgePolicy, "badges", "badgecord_moderator") && !profileBadgeIds.includes("badgecord_moderator")) profileBadgeIds.push("badgecord_moderator");
        if (staffBadgeVisible && badgeAllowedByPolicy(badgePolicy, "badges", "badgecord_staff") && (role === "owner" || role === "staff") && features.badges && features.featured
            && access.badges.includes("badgecord_staff") && !profileBadgeIds.includes("badgecord_staff")) {
            profileBadgeIds.push("badgecord_staff");
        }
        const nameBadgeIds = parseStoredBadgeIds(entry.name_badge_ids).filter(id => {
            if (!PUBLIC_NAME_BADGE_IDS.has(id) || !badgeAllowedByPolicy(badgePolicy, "nameBadges", id)) return false;
            if (BADGE_ACCESS_IDS.nameBadges.has(id)) return access.nameBadges.includes(id);
            return features.nameBadges || badgeMemberPolicyState(badgePolicy, "nameBadges", id) === "on"; // BADGECORD_MEMBER_ON_OVERRIDES_CATEGORY_FEATURE_V122079
        });
        const serverBadgeIds = parseStoredBadgeIds(entry.server_badge_ids).filter(id => PUBLIC_SERVER_BADGE_IDS.has(id) && badgeAllowedByPolicy(badgePolicy, "serverBadges", id)
            && (BADGE_ACCESS_IDS.serverBadges.has(id) ? access.serverBadges.includes(id) : (features.serverBadges || badgeMemberPolicyState(badgePolicy, "serverBadges", id) === "on"))); // BADGECORD_MEMBER_ON_OVERRIDES_CATEGORY_FEATURE_V122079

        const customStatus = CUSTOM_PROFILE_STATUS_SET.has(String(entry.custom_status)) ? entry.custom_status : null;
        if (profileBadgeIds.length || nameBadgeIds.length || serverBadgeIds.length || customStatus) {
            members.push({ discordUserId: entry.discord_user_id, profileBadgeIds, nameBadgeIds, serverBadgeIds, customStatus, isSuspended: false });
        }
    }
    return json({ members }, 200, { "Cache-Control": "no-store, max-age=0" });
}

async function handleApi(request, env, url) {
    const path = url.pathname;
    const method = request.method.toUpperCase();
    await ensureBadgePolicyTables(env); // BADGECORD_BADGE_POLICY_TABLES_AUTO_MIGRATION_V122079

    if (path === "/api/v1/auth/exchange" && method === "POST") return exchangeTicket(request, env);
    if (path === "/api/v1/auth/browser/start" && method === "POST") return createBrowserAuthFlow(request, env);
    if (path === "/api/v1/auth/browser/poll" && method === "POST") return pollBrowserAuthFlow(request, env);
    if (path === "/api/v1/public/staff" && method === "GET") return publicStaff(env);
    // Only explicitly published badge selections and the public suspension marker are
    // returned here. Profile viewers must not need to connect their own Badgecord account.
    if (path === "/api/v1/public/decorations" && method === "GET") return publicDecorations(env); // BADGECORD_PUBLIC_DECORATIONS_NO_VIEWER_SESSION_V122060

    const user = await getSession(request, env);
    if (!user) return json({ error: "Unauthorized. Connect your Discord account first." }, 401);
    const role = roleFor(user, env);
    const restricted = isAccountRestricted(user);

    // A restricted member may always inspect their own status and disconnect.
    // All member, badge and management actions remain blocked until the restriction ends.
    if (restricted && !((path === "/api/v1/me" && method === "GET")
        || (path === "/api/v1/auth/logout" && method === "POST")
)) {
        return json({ error: "This Badgecord Network account is restricted.", restricted: true,
            isSuspended: Number(user.is_suspended) === 1,
            timeoutUntil: user.timeout_until == null ? null : Number(user.timeout_until),
            reason: user.restriction_reason || null }, 403);
    }

    if (path === "/api/v1/me/custom-status" && method === "GET") { // BADGECORD_CUSTOM_PROFILE_STATUS_AUTHENTICATED_READ_V122085
        const row = await env.DB.prepare("SELECT status FROM badgecord_custom_profile_status WHERE discord_user_id = ?")
            .bind(user.discord_user_id).first();
        return json({ customStatus: CUSTOM_PROFILE_STATUS_SET.has(String(row?.status ?? "")) ? row.status : null });
    }
    if (path === "/api/v1/me/custom-status" && method === "PATCH") { // BADGECORD_CUSTOM_PROFILE_STATUS_BADGECORD_ONLY_SYNC_V122085
        const body = await bodyJson(request);
        const status = body?.status;
        if (status !== null && status !== "none" && !CUSTOM_PROFILE_STATUS_SET.has(String(status))) {
            return json({ error: "Invalid Badgecord profile status." }, 400);
        }
        if (status === null || status === "none") {
            await env.DB.prepare("DELETE FROM badgecord_custom_profile_status WHERE discord_user_id = ?")
                .bind(user.discord_user_id).run();
        } else {
            await env.DB.prepare(`INSERT INTO badgecord_custom_profile_status(discord_user_id, status, updated_at)
                VALUES(?, ?, ?)
                ON CONFLICT(discord_user_id) DO UPDATE SET status=excluded.status, updated_at=excluded.updated_at`)
                .bind(user.discord_user_id, status, Math.floor(Date.now() / 1000)).run();
        }
        return json({ ok: true, customStatus: status === "none" ? null : status });
    }
    if (path === "/api/v1/auth/logout" && method === "POST") {
        const token = (request.headers.get("Authorization") || "").slice(7).trim();
        // A disconnected Badgecord account no longer publishes its custom profile status.
        await env.DB.prepare("DELETE FROM badgecord_custom_profile_status WHERE discord_user_id = ?")
            .bind(user.discord_user_id).run();
        if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
        return json({ ok: true });
    }
    if (path === "/api/v1/me" && method === "GET") return json({ user: await userDto(user, env) });

    if (path === "/api/v1/announcements" && method === "GET") {
        const rows = await env.DB.prepare(`SELECT id, title, body, attachments_json, author_discord_user_id, author_name, created_at
            FROM badgecord_announcements ORDER BY id DESC LIMIT 100`).all();
        const announcements = (rows.results || []).map(row => {
            let attachments = [];
            try { attachments = JSON.parse(String(row.attachments_json || "[]")); } catch { attachments = []; }
            return { id: Number(row.id), title: String(row.title || ""), text: String(row.body || ""),
                attachments: Array.isArray(attachments) ? attachments : [], authorName: String(row.author_name || "Badgecord Staff"), createdAt: Number(row.created_at || 0),
                canManage: canManageAnnouncement(user, role, row.author_discord_user_id) };
        });
        return json({ announcements });
    }
    if (path === "/api/v1/announcements" && method === "POST") {
        if (role !== "owner" && role !== "staff") return json({ error: "Staff access required to publish announcements." }, 403);
        const body = await bodyJson(request);
        const title = typeof body?.title === "string" ? body.title.trim().slice(0, 120) : "";
        const announcementText = typeof body?.text === "string" ? body.text.trim().slice(0, 12000) : "";
        const attachments = Array.isArray(body?.attachments) ? body.attachments : [];
        if (!title || !announcementText) return json({ error: "A title and announcement text are required." }, 400);
        if (attachments.length > 4) return json({ error: "You can attach up to 4 files." }, 400);
        let totalBytes = 0;
        const safeAttachments = [];
        for (const file of attachments) {
            const name = typeof file?.name === "string" ? file.name.slice(0, 180) : "attachment";
            const type = typeof file?.type === "string" ? file.type.slice(0, 100) : "application/octet-stream";
            const dataUrl = typeof file?.dataUrl === "string" ? file.dataUrl : "";
            const match = dataUrl.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i);
            const normalizedType = type.toLowerCase();
            const allowedAttachmentType = normalizedType.startsWith("image/") || normalizedType.startsWith("video/")
                || ["application/pdf", "text/plain", "application/zip", "application/x-zip-compressed", "application/msword",
                    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                    "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                    "application/octet-stream"].includes(normalizedType);
            if (!match || match[1].toLowerCase() !== normalizedType || !allowedAttachmentType) return json({ error: `Unsupported or invalid attachment: ${name}` }, 400);
            const bytes = Math.floor(match[2].length * 3 / 4);
            totalBytes += bytes;
            if (bytes > 3 * 1024 * 1024 || totalBytes > 6 * 1024 * 1024) return json({ error: "Attachments are limited to 3 MB per file and 6 MB total." }, 413);
            safeAttachments.push({ name, type, size: bytes, dataUrl });
        }
        const authorName = String(user.global_name || user.username || "Badgecord Staff").slice(0, 80);
        const result = await env.DB.prepare(`INSERT INTO badgecord_announcements(title, body, attachments_json, author_discord_user_id, author_name, created_at)
            VALUES(?, ?, ?, ?, ?, ?)`).bind(title, announcementText, JSON.stringify(safeAttachments), user.discord_user_id, authorName, Math.floor(Date.now() / 1000)).run();
        return json({ ok: true, id: Number(result.meta?.last_row_id || 0) }, 201);
    }

    // PATCH / DELETE: Edit or delete an existing announcement.
    const announcementRoute = path.match(/^\/api\/v1\/announcements\/(\d+)$/);

    if (announcementRoute && (method === "PATCH" || method === "DELETE")) {
        const announcementId = Number(announcementRoute[1]);

        if (!Number.isSafeInteger(announcementId) || announcementId <= 0) {
            return json({ error: "Invalid announcement ID." }, 400);
        }

        const existing = await env.DB.prepare(`
            SELECT id, attachments_json, author_discord_user_id
            FROM badgecord_announcements
            WHERE id = ?
        `).bind(announcementId).first();

        if (!existing) {
            return json({ error: "Announcement not found." }, 404);
        }

        // BADGECORD_NEWS_ANNOUNCEMENT_MANAGE_PERMISSION_V122091
        // Authorisation is decided here from the authenticated session, never from client-sent data.
        if (!canManageAnnouncement(user, role, existing.author_discord_user_id)) {
            return json({ error: "You can only edit or delete your own announcements." }, 403);
        }

        if (method === "DELETE") {
            await env.DB.prepare(`
                DELETE FROM badgecord_announcements
                WHERE id = ?
            `).bind(announcementId).run();

            return json({ ok: true, id: announcementId });
        }

        const body = await bodyJson(request);

        if (!body || typeof body !== "object" || Array.isArray(body)) {
            return json({ error: "Invalid announcement data." }, 400);
        }

        const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
        const announcementText = typeof body.text === "string" ? body.text.trim().slice(0, 12000) : "";

        if (!title || !announcementText) {
            return json({ error: "A title and announcement text are required." }, 400);
        }

        let safeAttachments = [];

        // If attachments are omitted, keep the current attachments.
        // An explicitly supplied [] removes all attachments.
        if (!Object.prototype.hasOwnProperty.call(body, "attachments")) {
            try {
                const parsed = JSON.parse(String(existing.attachments_json || "[]"));
                safeAttachments = Array.isArray(parsed) ? parsed : [];
            } catch {
                safeAttachments = [];
            }
        } else {
            if (!Array.isArray(body.attachments)) {
                return json({ error: "Invalid attachments list." }, 400);
            }

            if (body.attachments.length > 4) {
                return json({ error: "You can attach up to 4 files." }, 400);
            }

            let totalBytes = 0;

            for (const file of body.attachments) {
                const name = typeof file?.name === "string" ? file.name.slice(0, 180) : "attachment";
                const type = typeof file?.type === "string" ? file.type.slice(0, 100) : "application/octet-stream";
                const dataUrl = typeof file?.dataUrl === "string" ? file.dataUrl : "";
                const match = dataUrl.match(/^data:([a-z0-9.+-]+\/[a-z0-9.+-]+);base64,([a-z0-9+/=]+)$/i);
                const normalizedType = type.toLowerCase();

                const allowedAttachmentType = normalizedType.startsWith("image/") || normalizedType.startsWith("video/")
                    || ["application/pdf", "text/plain", "application/zip", "application/x-zip-compressed", "application/msword",
                        "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
                        "application/vnd.ms-powerpoint", "application/vnd.openxmlformats-officedocument.presentationml.presentation",
                        "application/octet-stream"].includes(normalizedType);

                if (!match || match[1].toLowerCase() !== normalizedType || !allowedAttachmentType) {
                    return json({ error: `Unsupported or invalid attachment: ${name}` }, 400);
                }

                const bytes = Math.floor(match[2].length * 3 / 4);
                totalBytes += bytes;

                if (bytes > 3 * 1024 * 1024 || totalBytes > 6 * 1024 * 1024) {
                    return json({ error: "Attachments are limited to 3 MB per file and 6 MB total." }, 413);
                }

                safeAttachments.push({ name, type, size: bytes, dataUrl });
            }
        }

        await env.DB.prepare(`
            UPDATE badgecord_announcements
            SET title = ?, body = ?, attachments_json = ?
            WHERE id = ?
        `).bind(title, announcementText, JSON.stringify(safeAttachments), announcementId).run();

        return json({ ok: true, id: announcementId });
    }


    if (path === "/api/v1/badge-access/global" && method === "GET") {
        if (role !== "owner" && role !== "staff") return json({ error: "Staff access required." }, 403);
        return json({ globalBadgeAccess: await globalBadgeAccessSnapshot(env) });
    }
    if (path === "/api/v1/badge-access/global" && method === "PATCH") {
        if (role !== "owner" && role !== "staff") return json({ error: "Staff access required." }, 403);
        const body = await bodyJson(request);
        const category = body?.category;
        const badgeId = body?.badgeId;
        const enabled = body?.enabled;
        if (!BADGE_POLICY_CATEGORIES.includes(category) || typeof badgeId !== "string" || !PUBLIC_BADGE_ID_PATTERN.test(badgeId) || typeof enabled !== "boolean") {
            return json({ error: "Invalid global badge access setting." }, 400);
        }
        await env.DB.prepare(`INSERT INTO badgecord_global_badge_access(category, badge_id, enabled, updated_at, updated_by)
            VALUES(?, ?, ?, ?, ?)
            ON CONFLICT(category, badge_id) DO UPDATE SET enabled=excluded.enabled, updated_at=excluded.updated_at, updated_by=excluded.updated_by`)
            .bind(category, badgeId, enabled ? 1 : 0, Math.floor(Date.now() / 1000), user.discord_user_id).run();
        return json({ ok: true, globalBadgeAccess: await globalBadgeAccessSnapshot(env) });
    }

    const memberBadgePolicyRoute = path.match(/^\/api\/v1\/badge-access\/members\/(\d{5,25})$/);
    if (memberBadgePolicyRoute && (method === "GET" || method === "PATCH")) {
        if (role !== "owner" && role !== "staff") return json({ error: "Staff access required." }, 403);
        const targetId = memberBadgePolicyRoute[1];
        const target = await env.DB.prepare("SELECT * FROM users WHERE discord_user_id = ?").bind(targetId).first();
        if (!target) return json({ error: "Connected member not found." }, 404);
        const targetRole = roleFor(target, env);
        if (targetRole === "owner" || targetId === user.discord_user_id || (targetRole === "staff" && role !== "owner")) {
            return json({ error: "You cannot manage badge access for this account. Staff members are managed by the Owner; Staff cannot manage their own access." }, 403);
        }
        if (method === "GET") {
            return json({ badgePolicy: await badgePolicySnapshot(targetId, env), badgeAccess: await badgeAccessFor(target, env) });
        }

        const body = await bodyJson(request);
        const category = body?.category;
        const badgeId = body?.badgeId;
        const state = body?.state;
        if (!BADGE_POLICY_CATEGORIES.includes(category) || typeof badgeId !== "string" || !PUBLIC_BADGE_ID_PATTERN.test(badgeId) || !BADGE_POLICY_STATES.has(state)) {
            return json({ error: "Invalid member badge access setting." }, 400);
        }
        const globalPolicy = await globalBadgeAccessSnapshot(env);
        if (globalPolicy[category][badgeId] === false && state === "on") {
            return json({ error: "This badge is disabled globally. Enable it in Global Badge Access first." }, 409);
        }
        // Role badges must be controlled by their role actions, not by a cosmetic toggle.
        if (category === "badges" && (badgeId === "badgecord_staff" || badgeId === "badgecord_moderator")) {
            return json({ error: "This badge is role-managed. Use the Staff or Moderator role controls instead." }, 409);
        }

        await env.DB.prepare(`INSERT INTO badgecord_member_badge_access(discord_user_id, category, badge_id, state, updated_at, updated_by)
            VALUES(?, ?, ?, ?, ?, ?)
            ON CONFLICT(discord_user_id, category, badge_id) DO UPDATE SET state=excluded.state, updated_at=excluded.updated_at, updated_by=excluded.updated_by`)
            .bind(targetId, category, badgeId, state, Math.floor(Date.now() / 1000), user.discord_user_id).run();

        // Featured profile awards are true individual entitlements. ON grants
        // the entitlement; OFF/LOCKED removes it without changing global policy.
        if (category === "badges" && BADGE_ACCESS_IDS.badges.has(badgeId)) {
            if (state === "on") {
                await env.DB.prepare("INSERT INTO user_badge_access_config(discord_user_id, category, configured) VALUES(?, 'badges', 1) ON CONFLICT(discord_user_id, category) DO UPDATE SET configured=1")
                    .bind(targetId).run();
                await env.DB.prepare("INSERT OR IGNORE INTO user_badge_access(discord_user_id, category, badge_id) VALUES(?, 'badges', ?)")
                    .bind(targetId, badgeId).run();
                await env.DB.prepare("INSERT INTO user_features(discord_user_id, feature, enabled, user_set) VALUES(?, 'badges', 1, 1) ON CONFLICT(discord_user_id, feature) DO UPDATE SET enabled=1, user_set=1")
                    .bind(targetId).run();
                await env.DB.prepare("INSERT INTO user_features(discord_user_id, feature, enabled, user_set) VALUES(?, 'featured', 1, 1) ON CONFLICT(discord_user_id, feature) DO UPDATE SET enabled=1, user_set=1")
                    .bind(targetId).run();
            } else {
                await env.DB.prepare("DELETE FROM user_badge_access WHERE discord_user_id = ? AND category = ? AND badge_id = ?")
                    .bind(targetId, category, badgeId).run();
            }
        }

        // Partner is an awarded Featured badge: publish it immediately when
        // granted, and remove only that one badge when the award is revoked.
        if (category === "badges" && badgeId === "badgecord_partner") {
            const existing = await env.DB.prepare("SELECT profile_badge_ids, name_badge_ids, server_badge_ids FROM user_public_decorations WHERE discord_user_id = ?")
                .bind(targetId).first();
            const profileIds = parseStoredBadgeIds(existing?.profile_badge_ids).filter(id => id !== badgeId);
            if (state === "on") profileIds.push(badgeId);
            await env.DB.prepare(`INSERT INTO user_public_decorations(discord_user_id, profile_badge_ids, name_badge_ids, server_badge_ids, updated_at)
                VALUES(?, ?, ?, ?, ?)
                ON CONFLICT(discord_user_id) DO UPDATE SET profile_badge_ids=excluded.profile_badge_ids,
                name_badge_ids=excluded.name_badge_ids, server_badge_ids=excluded.server_badge_ids, updated_at=excluded.updated_at`)
                .bind(targetId, JSON.stringify(profileIds), JSON.stringify(parseStoredBadgeIds(existing?.name_badge_ids)), JSON.stringify(parseStoredBadgeIds(existing?.server_badge_ids)), Math.floor(Date.now() / 1000)).run();
        }
        const updatedTarget = await env.DB.prepare("SELECT * FROM users WHERE discord_user_id = ?").bind(targetId).first();
        return json({ ok: true, badgePolicy: await badgePolicySnapshot(targetId, env), badgeAccess: await badgeAccessFor(updatedTarget, env) });
    }

    if (path === "/api/v1/me/features" && method === "PATCH") { // BADGECORD_SELF_SERVICE_STANDARD_FEATURES_V122051
        if (role !== "user") return json({ error: "Standard feature preferences are self-service for regular Network members. Staff and Owner keep their automatic access; Moderator access is role-limited." }, 403);
        const body = await bodyJson(request);
        if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid feature settings." }, 400);
        const standardFeatures = ["badges", "nameBadges", "serverBadges"];
        const keys = Object.keys(body);
        if (keys.length === 0 || keys.some(key => !standardFeatures.includes(key))) {
            return json({ error: "You can change only Badges, Name Badges and Server Badges here. Featured items must be granted by Staff." }, 400);
        }
        for (const feature of keys) {
            if (typeof body[feature] !== "boolean") return json({ error: `Invalid ${feature} permission value.` }, 400);
            await env.DB.prepare(`INSERT INTO user_features(discord_user_id, feature, enabled, user_set)
                VALUES(?, ?, ?, 1)
                ON CONFLICT(discord_user_id, feature) DO UPDATE SET enabled=excluded.enabled, user_set=1`)
                .bind(user.discord_user_id, feature, body[feature] ? 1 : 0).run();
        }
        const updatedUser = await env.DB.prepare("SELECT * FROM users WHERE discord_user_id = ?").bind(user.discord_user_id).first();
        return json({ ok: true, user: await userDto(updatedUser, env) });
    }
    if (path === "/api/v1/me/decorations" && method === "PATCH") return updateMyPublicDecorations(request, env, user);
    if (path === "/api/v1/me/staff-badge" && method === "PATCH") {
        if (role !== "owner" && role !== "staff") return json({ error: "Badgecord Staff access is required." }, 403);
        const features = await featuresFor(user, env);
        const badgeAccess = await badgeAccessFor(user, env);
        const staffBadgeGranted = badgeAccess.badges.includes("badgecord_staff");
        if ((!features.badges || !features.featured || !staffBadgeGranted) && role !== "owner") return json({ error: "Badges, the Badgecord Staff Featured badge and Featured access are required." }, 403);
        const body = await bodyJson(request);
        const enabled = body?.enabled === true;
        await env.DB.prepare("UPDATE users SET staff_badge_enabled = ?, staff_badge_visibility_set = 1, updated_at = ? WHERE discord_user_id = ?")
            .bind(enabled ? 1 : 0, Math.floor(Date.now() / 1000), user.discord_user_id).run();
        return json({ ok: true, enabled });
    }

    if (path === "/api/v1/users" && method === "GET") {
        const { results } = await env.DB.prepare("SELECT * FROM users ORDER BY connected_at DESC").all();
        // Members only receive public directory fields. IDs, roles, features, avatars
        // and moderation state are returned exclusively to authenticated Staff.
        if (role !== "owner" && role !== "staff" && role !== "moderator") {
            return json({ users: (results || []).map(entry => ({
                name: entry.global_name || entry.username,
                connectedAt: entry.connected_at == null ? null : Number(entry.connected_at)
            })) });
        }
        const users = [];
        for (const entry of results || []) users.push(await userDto(entry, env));
        return json({ users });
    }
    if (path === "/api/v1/staff" && method === "GET") { // BADGECORD_TEAM_DIRECTORY_SHOWS_MODERATOR_ROLE_V122034
        if (role !== "owner" && role !== "staff") return json({ error: "Staff access required." }, 403);
        const { results } = await env.DB.prepare(`SELECT * FROM users
            WHERE is_staff = 1 OR is_moderator = 1 OR discord_user_id = ?
            ORDER BY CASE WHEN discord_user_id = ? THEN 0 WHEN is_staff = 1 THEN 1 WHEN is_moderator = 1 THEN 2 ELSE 3 END,
                username COLLATE NOCASE`)
            .bind(String(env.OWNER_DISCORD_USER_ID || ""), String(env.OWNER_DISCORD_USER_ID || "")).all();
        const members = [];
        for (const entry of results || []) {
            if (!isAccountRestricted(entry)) members.push(await userDto(entry, env));
        }
        return json({ members });
    }
    if (path === "/api/v1/staff" && method === "POST") {
        if (role !== "owner") return json({ error: "Owner access required." }, 403);
        const body = await bodyJson(request);
        const id = typeof body?.discordUserId === "string" ? body.discordUserId : "";
        if (!/^\d{5,25}$/.test(id)) return json({ error: "Select a connected Discord user." }, 400);
        if (id === String(env.OWNER_DISCORD_USER_ID || "")) return json({ error: "The owner is already staff." }, 409);
        const target = await env.DB.prepare("SELECT * FROM users WHERE discord_user_id = ?").bind(id).first();
        if (!target) return json({ error: "That account has not connected to the Badgecord Network yet." }, 404);
        if (isAccountRestricted(target)) return json({ error: "A restricted member cannot be promoted to Staff." }, 409);
        await env.DB.prepare("UPDATE users SET is_staff = 1, is_moderator = 0, staff_badge_enabled = 1, staff_badge_visibility_set = 0, updated_at = ? WHERE discord_user_id = ?").bind(Math.floor(Date.now() / 1000), id).run();
        for (const feature of FEATURES) await env.DB.prepare("INSERT INTO user_features(discord_user_id, feature, enabled, user_set) VALUES(?, ?, 1, 1) ON CONFLICT(discord_user_id, feature) DO UPDATE SET enabled=1, user_set=1").bind(id, feature).run();
        // Every promoted Staff member receives the Badgecord Staff Featured Profile Badge.
        await env.DB.prepare("INSERT INTO user_badge_access_config(discord_user_id, category, configured) VALUES(?, 'badges', 1) ON CONFLICT(discord_user_id, category) DO UPDATE SET configured=1")
            .bind(id).run();
        await env.DB.prepare("INSERT OR IGNORE INTO user_badge_access(discord_user_id, category, badge_id) VALUES(?, 'badges', 'badgecord_staff')")
            .bind(id).run();
        await env.DB.prepare("DELETE FROM user_badge_access WHERE discord_user_id = ? AND category = 'nameBadges' AND badge_id = 'badgecord_staff'")
            .bind(id).run();
        return json({ ok: true });
    }
    // Staff and Owner may assign the role-bound Featured Moderator badge. Moderators
    // never gain Staff or badge-management rights; removing an existing role stays Owner-only.
    if (path === "/api/v1/moderators" && method === "POST") { // BADGECORD_STAFF_CAN_GRANT_MODERATOR_V122035
        if (role !== "owner" && role !== "staff") return json({ error: "Staff access required." }, 403);
        const body = await bodyJson(request);
        const id = typeof body?.discordUserId === "string" ? body.discordUserId : "";
        if (!/^\d{5,25}$/.test(id)) return json({ error: "Select a connected Discord user." }, 400);
        if (id === user.discord_user_id || id === String(env.OWNER_DISCORD_USER_ID || "")) return json({ error: "The Owner cannot be assigned the Moderator role." }, 403);
        const target = await env.DB.prepare("SELECT * FROM users WHERE discord_user_id = ?").bind(id).first();
        if (!target) return json({ error: "That account has not connected to the Badgecord Network yet." }, 404);
        if (isAccountRestricted(target)) return json({ error: "A restricted member cannot be promoted to Moderator." }, 409);
        if (roleFor(target, env) === "staff" || roleFor(target, env) === "owner") return json({ error: "Staff and Owner accounts cannot be assigned the Moderator role." }, 409);
        await env.DB.prepare("UPDATE users SET is_moderator = 1, staff_badge_enabled = 0, updated_at = ? WHERE discord_user_id = ?")
            .bind(Math.floor(Date.now() / 1000), id).run();
        return json({ ok: true, role: "moderator" });
    }
    const moderatorDelete = path.match(/^\/api\/v1\/moderators\/(\d{5,25})$/);
    if (moderatorDelete && method === "DELETE") {
        if (role !== "owner") return json({ error: "Owner access required." }, 403);
        const id = moderatorDelete[1];
        const removed = await env.DB.prepare("UPDATE users SET is_moderator = 0, updated_at = ? WHERE discord_user_id = ? AND is_staff = 0 AND discord_user_id <> ?")
            .bind(Math.floor(Date.now() / 1000), id, String(env.OWNER_DISCORD_USER_ID || "")).run();
        return json({ ok: true, role: "user" });
    }

    const staffDelete = path.match(/^\/api\/v1\/staff\/(\d{5,25})$/);
    if (staffDelete && method === "DELETE") {
        if (role !== "owner") return json({ error: "Owner access required." }, 403);
        const id = staffDelete[1];
        if (id === String(env.OWNER_DISCORD_USER_ID || "")) return json({ error: "The owner cannot be removed from Staff." }, 403);
        await env.DB.prepare("UPDATE users SET is_staff = 0, staff_badge_enabled = 0, updated_at = ? WHERE discord_user_id = ?").bind(Math.floor(Date.now() / 1000), id).run();
        await env.DB.prepare("DELETE FROM user_badge_access WHERE discord_user_id = ? AND category = 'badges' AND badge_id = 'badgecord_staff'")
            .bind(id).run();
        await env.DB.prepare("DELETE FROM user_badge_access WHERE discord_user_id = ? AND category = 'nameBadges' AND badge_id = 'badgecord_staff'")
            .bind(id).run();
        return json({ ok: true });
    }

    const featureRoute = path.match(/^\/api\/v1\/users\/(\d{5,25})\/features$/);
    if (featureRoute && method === "PATCH") {
        if (role !== "owner" && role !== "staff") return json({ error: "Staff access required." }, 403);
        const id = featureRoute[1];
        const target = await env.DB.prepare("SELECT * FROM users WHERE discord_user_id = ?").bind(id).first();
        if (!target) return json({ error: "Connected user not found." }, 404);
        const targetRole = roleFor(target, env);
        if (id === user.discord_user_id || targetRole === "owner" || (role !== "owner" && targetRole === "staff")) {
            return json({ error: "Staff can only change feature access for regular members. The Owner can manage Staff members." }, 403);
        }
        const body = await bodyJson(request);
        if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid feature settings." }, 400);
        for (const feature of FEATURES) {
            if (Object.prototype.hasOwnProperty.call(body, feature) && typeof body[feature] !== "boolean") {
                return json({ error: `Invalid ${feature} permission value.` }, 400);
            }
        }

        // BADGECORD_PER_BADGE_ACCESS_PATCH_V122022. Null is intentionally not
        // accepted here: an explicit empty array means revoke every badge in a category.
        let validatedBadgeAccess = null;
        if (Object.prototype.hasOwnProperty.call(body, "badgeAccess")) {
            const access = body.badgeAccess;
            if (!access || typeof access !== "object" || Array.isArray(access)
                || Object.keys(access).some(category => !BADGE_ACCESS_CATEGORIES.includes(category))) {
                return json({ error: "Invalid individual badge access settings." }, 400);
            }
            validatedBadgeAccess = {};
            for (const category of BADGE_ACCESS_CATEGORIES) {
                if (!Object.prototype.hasOwnProperty.call(access, category)) continue;
                const values = access[category];
                if (!Array.isArray(values) || values.length > 250 || values.some(value => typeof value !== "string"
                    || !(BADGE_ACCESS_IDS[category].has(value) || (category === "badges" && value === "badgecord_moderator")))) {
                    return json({ error: `Invalid badge IDs for ${category}. Refresh the Users page and try again.` }, 400);
                }
                validatedBadgeAccess[category] = [...new Set(values)];
            }
        }

        for (const feature of FEATURES) {
            if (Object.prototype.hasOwnProperty.call(body, feature)) {
                await env.DB.prepare("INSERT INTO user_features(discord_user_id, feature, enabled, user_set) VALUES(?, ?, ?, 1) ON CONFLICT(discord_user_id, feature) DO UPDATE SET enabled=excluded.enabled, user_set=1")
                    .bind(id, feature, body[feature] ? 1 : 0).run();
            }
        }

        if (validatedBadgeAccess) {
            // The Featured Moderator badge is not a cosmetic-only grant: it is
            // the role assignment itself. Staff can promote; only Owner can revoke.
            if (Object.prototype.hasOwnProperty.call(validatedBadgeAccess, "badges")) { // BADGECORD_FEATURED_MODERATOR_BADGE_ASSIGNMENT_BRIDGE_V122035
                const moderatorSelected = validatedBadgeAccess.badges.includes("badgecord_moderator");
                const currentTargetRole = roleFor(target, env);
                if (moderatorSelected && currentTargetRole !== "moderator") {
                    if (currentTargetRole !== "user") return json({ error: "Only regular members can be assigned the Moderator role." }, 409);
                    if (isAccountRestricted(target)) return json({ error: "A restricted member cannot be promoted to Moderator." }, 409);
                    await env.DB.prepare("UPDATE users SET is_moderator = 1, staff_badge_enabled = 0, updated_at = ? WHERE discord_user_id = ?")
                        .bind(Math.floor(Date.now() / 1000), id).run();
                } else if (!moderatorSelected && currentTargetRole === "moderator") {
                    if (role !== "owner") return json({ error: "Only the Owner can remove the Moderator role." }, 403);
                    await env.DB.prepare("UPDATE users SET is_moderator = 0, updated_at = ? WHERE discord_user_id = ?")
                        .bind(Math.floor(Date.now() / 1000), id).run();
                }
            }
            for (const [category, values] of Object.entries(validatedBadgeAccess)) {
                await env.DB.prepare("INSERT INTO user_badge_access_config(discord_user_id, category, configured) VALUES(?, ?, 1) ON CONFLICT(discord_user_id, category) DO UPDATE SET configured=1")
                    .bind(id, category).run();
                await env.DB.prepare("DELETE FROM user_badge_access WHERE discord_user_id = ? AND category = ?")
                    .bind(id, category).run();
                for (const badgeId of values) {
                    if (category === "badges" && badgeId === "badgecord_moderator") continue;
                    await env.DB.prepare("INSERT INTO user_badge_access(discord_user_id, category, badge_id) VALUES(?, ?, ?)")
                        .bind(id, category, badgeId).run();
                }
            }

            if (Object.prototype.hasOwnProperty.call(validatedBadgeAccess, "badges")) {
                const partnerGranted = validatedBadgeAccess.badges.includes("badgecord_partner");
                // A Featured Partner award must be immediately usable; do not leave
                // the recipient with a hidden grant behind a false Featured switch.
                if (partnerGranted) {
                    await env.DB.prepare("INSERT INTO user_features(discord_user_id, feature, enabled, user_set) VALUES(?, 'featured', 1, 1) ON CONFLICT(discord_user_id, feature) DO UPDATE SET enabled=1, user_set=1")
                        .bind(id).run();
                }

                // Store the award in the public profile selection as part of the
                // grant/revoke transaction path. Existing name/server choices survive.
                const existingDecorations = await env.DB.prepare("SELECT profile_badge_ids, name_badge_ids, server_badge_ids FROM user_public_decorations WHERE discord_user_id = ?")
                    .bind(id).first();
                const profileBadgeIds = parseStoredBadgeIds(existingDecorations?.profile_badge_ids)
                    .filter(badgeId => badgeId !== "badgecord_partner");
                if (partnerGranted) profileBadgeIds.push("badgecord_partner");
                await env.DB.prepare(`INSERT INTO user_public_decorations(
                    discord_user_id, profile_badge_ids, name_badge_ids, server_badge_ids, updated_at
                ) VALUES(?, ?, ?, ?, ?)
                ON CONFLICT(discord_user_id) DO UPDATE SET
                    profile_badge_ids=excluded.profile_badge_ids,
                    name_badge_ids=excluded.name_badge_ids,
                    server_badge_ids=excluded.server_badge_ids,
                    updated_at=excluded.updated_at`)
                    .bind(id, JSON.stringify(profileBadgeIds), JSON.stringify(parseStoredBadgeIds(existingDecorations?.name_badge_ids)), JSON.stringify(parseStoredBadgeIds(existingDecorations?.server_badge_ids)), Math.floor(Date.now() / 1000)).run();
            }
        }
        return json({ ok: true });
    }

    const warningsListRoute = path.match(/^\/api\/v1\/users\/(\d{5,25})\/warnings$/);
    const warningItemRoute = path.match(/^\/api\/v1\/users\/(\d{5,25})\/warnings\/(\d+)$/);
    if ((warningsListRoute && method === "GET") || (warningItemRoute && method === "DELETE")) { // BADGECORD_MODERATOR_WARNING_LIST_AND_REVOCATION_V122035
        if (role !== "owner" && role !== "staff" && role !== "moderator") return json({ error: "Moderation access required." }, 403);
        const targetId = warningsListRoute ? warningsListRoute[1] : warningItemRoute[1];
        const target = await env.DB.prepare("SELECT * FROM users WHERE discord_user_id = ?").bind(targetId).first();
        if (!target) return json({ error: "Connected user not found." }, 404);
        const targetRole = roleFor(target, env);
        if (targetId === user.discord_user_id || targetRole === "owner") return json({ error: "You cannot manage warnings for yourself or the Owner." }, 403);
        if (role === "moderator" && targetRole !== "user") return json({ error: "Moderators can only manage warnings for regular members." }, 403);
        if (role === "staff" && targetRole === "staff") return json({ error: "Staff cannot manage warnings for other Staff members. The Owner can manage Staff." }, 403);

        if (method === "GET") {
            const { results } = await env.DB.prepare(`SELECT w.id, w.actor_discord_user_id, w.reason, w.created_at, w.cleared_at, w.cleared_by,
                    COALESCE(actor.global_name, actor.username, w.actor_discord_user_id) AS actor_name
                FROM moderation_warnings w
                LEFT JOIN users actor ON actor.discord_user_id = w.actor_discord_user_id
                WHERE w.target_discord_user_id = ?
                ORDER BY w.created_at DESC, w.id DESC
                LIMIT 100`).bind(targetId).all();
            return json({ warnings: (results || []).map(warning => ({
                id: Number(warning.id),
                actorDiscordUserId: warning.actor_discord_user_id,
                actorName: warning.actor_name || null,
                reason: warning.reason || null,
                createdAt: Number(warning.created_at),
                clearedAt: warning.cleared_at == null ? null : Number(warning.cleared_at),
                clearedBy: warning.cleared_by || null
            })) });
        }

        const warningId = Number(warningItemRoute[2]);
        if (!Number.isSafeInteger(warningId) || warningId <= 0) return json({ error: "Invalid warning ID." }, 400);
        const now = Math.floor(Date.now() / 1000);
        const cleared = await env.DB.prepare(`UPDATE moderation_warnings
            SET cleared_at = ?, cleared_by = ?
            WHERE id = ? AND target_discord_user_id = ? AND cleared_at IS NULL`)
            .bind(now, user.discord_user_id, warningId, targetId).run();
        if (Number(cleared?.meta?.changes ?? 0) !== 1) return json({ error: "Active warning not found." }, 404);
        return json({ ok: true, warningId, clearedAt: now });
    }

    const moderationRoute = path.match(/^\/api\/v1\/users\/(\d{5,25})\/moderation$/);
    if (moderationRoute && method === "PATCH") {
        if (role !== "owner" && role !== "staff" && role !== "moderator") return json({ error: "Moderation access required." }, 403);
        const id = moderationRoute[1];
        const target = await env.DB.prepare("SELECT * FROM users WHERE discord_user_id = ?").bind(id).first();
        if (!target) return json({ error: "Connected user not found." }, 404);
        const targetRole = roleFor(target, env);
        if (id === user.discord_user_id || targetRole === "owner") return json({ error: "You cannot moderate yourself or the Owner." }, 403);
        if (role === "moderator" && targetRole !== "user") return json({ error: "Moderators can only moderate regular members, not Staff or other Moderators." }, 403);
        if (role === "staff" && targetRole === "staff") return json({ error: "Staff cannot moderate other Staff members. The Owner can manage Staff." }, 403);
        const body = await bodyJson(request);
        if (!body || typeof body !== "object" || Array.isArray(body)) return json({ error: "Invalid moderation request." }, 400);
        const action = String(body.action || "");
        const moderatorActions = new Set(["warn", "timeout", "suspend", "clearTimeout"]);
        const staffActions = new Set(["warn", "timeout", "suspend", "clearTimeout", "unsuspend"]);
        if (!(role === "moderator" ? moderatorActions : staffActions).has(action)) {
            return json({ error: role === "moderator" ? "Moderators may warn, timeout, suspend and clear timeouts for regular members. Only Staff can lift suspensions; active warnings are removed through the warning history." : "Unknown Badgecord moderation action." }, 403);
        }
        const reason = typeof body.reason === "string" ? body.reason.trim().slice(0, 240) : "";
        const now = Math.floor(Date.now() / 1000);
        let timeoutUntil = null;
        if (action === "timeout" && Number(target.is_suspended) === 1) {
            return json({ error: "This account is suspended. A Staff member or Owner must lift the suspension before applying a timeout." }, 409);
        }

        if (action === "warn") {
            await env.DB.prepare(`INSERT INTO moderation_warnings(actor_discord_user_id, target_discord_user_id, reason, created_at)
                VALUES(?, ?, ?, ?)`).bind(user.discord_user_id, id, reason || null, now).run();
            const warningCount = Number((await env.DB.prepare("SELECT COUNT(*) AS count FROM moderation_warnings WHERE target_discord_user_id = ? AND cleared_at IS NULL").bind(id).first())?.count || 0);
            return json({ ok: true, action, warningCount });
        }

        if (action === "timeout") {
            const minutes = Number(body.minutes);
            if (!Number.isInteger(minutes) || minutes < 1 || minutes > 10080) {
                return json({ error: "Timeout must be between 1 and 10080 minutes." }, 400);
            }
            timeoutUntil = now + minutes * 60;
            await env.DB.prepare(`UPDATE users SET is_suspended = 0, timeout_until = ?, restriction_reason = ?,
                restriction_updated_at = ?, restriction_updated_by = ?, updated_at = ? WHERE discord_user_id = ?`)
                .bind(timeoutUntil, reason || null, now, user.discord_user_id, now, id).run();
        } else if (action === "suspend") {
            await env.DB.prepare(`UPDATE users SET is_suspended = 1, timeout_until = NULL, restriction_reason = ?,
                restriction_updated_at = ?, restriction_updated_by = ?, updated_at = ? WHERE discord_user_id = ?`)
                .bind(reason || null, now, user.discord_user_id, now, id).run();
        } else if (action === "unsuspend") {
            await env.DB.prepare(`UPDATE users SET is_suspended = 0, timeout_until = NULL, restriction_reason = NULL,
                restriction_updated_at = ?, restriction_updated_by = ?, updated_at = ? WHERE discord_user_id = ?`)
                .bind(now, user.discord_user_id, now, id).run();
        } else if (action === "clearTimeout") {
            await env.DB.prepare(`UPDATE users SET timeout_until = NULL,
                restriction_reason = CASE WHEN is_suspended = 1 THEN restriction_reason ELSE NULL END,
                restriction_updated_at = ?, restriction_updated_by = ?, updated_at = ? WHERE discord_user_id = ?`)
                .bind(now, user.discord_user_id, now, id).run();
        }

        if (action === "timeout") {
        } else if (action === "suspend") {
        } else if (action === "unsuspend") {
        } else if (action === "clearTimeout") {
        }

        await env.DB.prepare(`INSERT INTO moderation_audit(actor_discord_user_id, target_discord_user_id, action, reason, timeout_until, created_at)
            VALUES(?, ?, ?, ?, ?, ?)`)
            .bind(user.discord_user_id, id, action, reason || null, timeoutUntil, now).run();
        return json({ ok: true, action, timeoutUntil });
    }
    return json({ error: "Not found." }, 404);
}

export default {
    async fetch(request, env) {
        if (request.method === "OPTIONS") return withCors(new Response(null, { status: 204 }), request, env);
        const url = new URL(request.url);
        let response;
        try {
            if (url.pathname === "/auth/discord/start" && request.method === "GET") response = await oauthStart(request, env);
            else if (url.pathname === "/auth/discord/callback" && request.method === "GET") response = await oauthCallback(request, env);
            else if (url.pathname.startsWith("/api/v1/")) response = await handleApi(request, env, url);
            else response = json({ app: "Badgecord Network", status: "ok" });
        } catch (error) {
            console.error("Badgecord Network error", error);
            response = json({ error: "Internal Badgecord Network error." }, 500);
        }
        return withCors(response, request, env);
    }
};
