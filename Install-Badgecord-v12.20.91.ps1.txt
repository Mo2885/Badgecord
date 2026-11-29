$ErrorActionPreference = "Stop"

Write-Host "Badgecord v12.20.91 - News edit/delete, larger badges and container-free Name/Server Badges" -ForegroundColor Cyan
Write-Host "Keeps native-size profile badges with Discord badge details, publishes Featured Partner grants, renders individual badge rows, uses ON/OFF status toggle with LOCKED policy state, keeps Name Badges beside usernames and Server Badges by server tags, publishes Staff as a Featured profile badge, centers Badgecord hover cards, and includes Staff member management plus Moderator warn, timeout, suspend, warning removal and clear-timeout controls; Staff-only suspension lifts. The single Badgecord settings category, persistent Vencord DataStore sessions and narrowly scoped native CSP permission remain enabled. Discord-owned badge assets are referenced from official CDN URLs. Badgecord UI images are embedded after local PNG validation." -ForegroundColor DarkGray

try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch { }

$sourceFile = Join-Path $PSScriptRoot "badgecord\index.tsx"
$workerFile = Join-Path $PSScriptRoot "network-backend\worker.js"
$assetTemplate = Join-Path $PSScriptRoot "badgecord\badgecordAssets.ts"
$vencord = Join-Path $HOME "Downloads\Vencord"
$targetDir = Join-Path $vencord "src\userplugins\badgecord"
$targetFile = Join-Path $targetDir "index.tsx"
$targetAssets = Join-Path $targetDir "badgecordAssets.ts"
$nativeTemplate = Join-Path $PSScriptRoot "badgecord\native.ts"
$targetNative = Join-Path $targetDir "native.ts"

if (!(Test-Path -LiteralPath $sourceFile)) { throw "Badgecord source file not found: $sourceFile" }
if (!(Test-Path -LiteralPath $workerFile)) { throw "Badgecord Network Worker is missing: $workerFile" }
if (!(Test-Path -LiteralPath $assetTemplate)) { throw "Badgecord asset module template not found: $assetTemplate" }
if (!(Test-Path -LiteralPath $nativeTemplate)) { throw "Badgecord native CSP module not found: $nativeTemplate" }
$nativeSource = Get-Content -LiteralPath $nativeTemplate -Raw -Encoding UTF8
if (!$nativeSource.Contains('CspPolicies["j084zpcebg.apps.bot-hosting.cloud"] = ConnectSrc;')) { throw "Native module validation failed: the scoped Badgecord Network CSP permission is missing." }
$underConstructionGifPath = Join-Path $PSScriptRoot "badgecord\under-construction.gif"
if (!(Test-Path -LiteralPath $underConstructionGifPath)) { throw "Under-construction GIF is missing: $underConstructionGifPath" }
$underConstructionGifBytes = [System.IO.File]::ReadAllBytes($underConstructionGifPath)
$accountIconPath = Join-Path $PSScriptRoot "badgecord\account-tab-icon.png"
$staffBadgePath = Join-Path $PSScriptRoot "badgecord\badgecord-staff.png"
$categoryIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-category-icon.png"
$badgesCategoryIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-badges-category-icon.png"
$badgeAccessCategoryIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-badge-access-category-icon.png"
$toggleOffPath = Join-Path $PSScriptRoot "badgecord\badgecord-toggle-off.png"
$toggleOnPath = Join-Path $PSScriptRoot "badgecord\badgecord-toggle-on.png"
$youtubeBadgeIconPath = Join-Path $PSScriptRoot "badgecord\youtube-creator-badge.png"
$youtubeBadgeArtworkPath = Join-Path $PSScriptRoot "badgecord\youtube-creator-artwork.png"
$developerBadgeIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-developer.png"
$moderatorBadgeIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-moderator.png"
$disabledToggleIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-toggle-disabled.png"
$partnerBadgePath = Join-Path $PSScriptRoot "badgecord\badgecord-partner.png"
$suspendedBadgePath = Join-Path $PSScriptRoot "badgecord\badgecord-suspended.png"
$statusCategoryIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-status-category-icon.png"
$newsCategoryIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-news-category-icon.png"
$newsDeleteIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-news-delete.png"
$newsEditIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-news-edit.png"
$statusOnlineIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-status-online.png"
$statusIdleIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-status-idle.png"
$statusDndIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-status-dnd.png"
$statusOfflineIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-status-offline.png"
$statusStreamingIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-status-streaming.png"
$statusMobileOnlineIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-status-mobile-online.png"
$statusNoneIconPath = Join-Path $PSScriptRoot "badgecord\badgecord-status-none.png"
foreach ($imagePath in @($accountIconPath, $staffBadgePath, $categoryIconPath, $badgesCategoryIconPath, $badgeAccessCategoryIconPath, $toggleOffPath, $toggleOnPath, $youtubeBadgeIconPath, $youtubeBadgeArtworkPath, $developerBadgeIconPath, $moderatorBadgeIconPath, $disabledToggleIconPath, $partnerBadgePath, $suspendedBadgePath, $statusCategoryIconPath, $statusOnlineIconPath, $statusIdleIconPath, $statusDndIconPath, $statusOfflineIconPath, $statusStreamingIconPath, $statusMobileOnlineIconPath, $statusNoneIconPath, $newsCategoryIconPath, $newsDeleteIconPath, $newsEditIconPath)) {
    if (!(Test-Path -LiteralPath $imagePath)) { throw "Required Badgecord PNG asset is missing: $imagePath. The plugin was not changed." }
    $png = [System.IO.File]::ReadAllBytes($imagePath)
    if ($png.Length -lt 32 -or [System.BitConverter]::ToString($png[0..7]) -ne '89-50-4E-47-0D-0A-1A-0A') { throw "Invalid PNG asset: $imagePath. The plugin was not changed." }
}
$accountIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($accountIconPath))
$staffBadgeBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($staffBadgePath))
$categoryIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($categoryIconPath))
$badgesCategoryIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($badgesCategoryIconPath))
$badgeAccessCategoryIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($badgeAccessCategoryIconPath))
$toggleOffBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($toggleOffPath))
$toggleOnBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($toggleOnPath))
$youtubeBadgeIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($youtubeBadgeIconPath))
$youtubeBadgeArtworkBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($youtubeBadgeArtworkPath))
$developerBadgeIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($developerBadgeIconPath))
$moderatorBadgeIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($moderatorBadgeIconPath))
$disabledToggleIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($disabledToggleIconPath))
$partnerBadgeBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($partnerBadgePath))
$suspendedBadgeBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($suspendedBadgePath))
$statusCategoryIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($statusCategoryIconPath))
$newsCategoryIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($newsCategoryIconPath))
$newsDeleteIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($newsDeleteIconPath))
$newsEditIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($newsEditIconPath))
$statusOnlineIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($statusOnlineIconPath))
$statusIdleIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($statusIdleIconPath))
$statusDndIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($statusDndIconPath))
$statusOfflineIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($statusOfflineIconPath))
$statusStreamingIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($statusStreamingIconPath))
$statusMobileOnlineIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($statusMobileOnlineIconPath))
$statusNoneIconBase64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($statusNoneIconPath))
if ($underConstructionGifBytes.Length -lt 32 -or [System.Text.Encoding]::ASCII.GetString($underConstructionGifBytes, 0, 6) -notin @('GIF87a', 'GIF89a')) { throw "Under-construction artwork is not a valid GIF. The plugin was not changed." }
if (!(Test-Path -LiteralPath (Join-Path $vencord "package.json"))) { throw "Vencord project not found: $vencord" }

$runningDiscord = @(Get-Process -Name Discord,DiscordPTB,DiscordCanary -ErrorAction SilentlyContinue)
if ($runningDiscord.Count -gt 0) {
    $runningNames = ($runningDiscord | Select-Object -ExpandProperty ProcessName -Unique) -join ", "
    throw "Close Discord completely before installing Badgecord. Still running: $runningNames"
}

$source = Get-Content -LiteralPath $sourceFile -Raw -Encoding UTF8
$workerSource = Get-Content -LiteralPath $workerFile -Raw -Encoding UTF8
$installerScript = Get-Content -LiteralPath $PSCommandPath -Raw -Encoding UTF8
if (!$source.Contains("BADGECORD_MANAGE_BADGES_ACCESS_PAGE_V122079") -or !$source.Contains("Global Badge Access") -or !$source.Contains("Member Badges")) { throw "Source validation failed: Staff Global Badge Access and Member Badges panels are missing." }
if (!$source.Contains("BADGECORD_MANAGE_BADGES_ACCESS_SCOPE_DROPDOWN_V122080") -or !$source.Contains('value="global"') -or !$source.Contains('value="private"') -or !$source.Contains("showScopeShortcut")) { throw "Source validation failed: top Global/Private scope dropdown and its top-right shortcut are missing." }
if (!$source.Contains("BADGECORD_BADGE_ACCESS_CATEGORY_ARTWORK_V122080") -or !$source.Contains("BADGECORD_BADGE_ACCESS_CATEGORY_ICON")) { throw "Source validation failed: the supplied Manage Badges Access category artwork is not wired." }
if (!$source.Contains("BADGECORD_SUSPENDED_BADGE_PROFILE_SIZE_20PX_V122085") -or !$source.Contains("Math.max(height, 20)")) { throw "Source validation failed: Account Suspendet profile badge size increase is missing." }
if (!$source.Contains("BADGECORD_NEWS_ANNOUNCEMENTS_CATEGORY_V122090") -or !$source.Contains("BADGECORD_NEWS_CATEGORY_ICON")) { throw "Source validation failed: News category is not wired." }
if (!$source.Contains("BADGECORD_NEWS_ANNOUNCEMENT_MANAGE_ACTIONS_V122091") -or !$source.Contains("BADGECORD_NEWS_EDIT_ICON") -or !$source.Contains("BADGECORD_NEWS_DELETE_ICON") -or !$source.Contains('method: "PATCH", body: { title: editTitle.trim()') -or !$source.Contains('/api/v1/announcements/${id}')) { throw "Source validation failed: News edit/delete actions are not wired." }
if (!$source.Contains("BADGECORD_BADGE_SIZES_NATIVE_V122091") -or !$source.Contains("BADGECORD_PROFILE_NAME_SERVER_BADGES_NO_CONTAINER_V122091") -or !$source.Contains("BADGECORD_NATIVE_PROFILE_BADGE_PX = 22")) { throw "Source validation failed: v12.20.91 badge size or container markers are missing." }
if (!$workerSource.Contains("BADGECORD_NEWS_ANNOUNCEMENT_MANAGE_PERMISSION_V122091") -or !$workerSource.Contains("canManageAnnouncement(user, role, existing.author_discord_user_id)")) { throw "Worker validation failed: server-side announcement edit/delete permission check is missing." }
if (!$source.Contains("BADGECORD_STATUS_CATEGORY_ARTWORK_V122082") -or !$source.Contains("BADGECORD_STATUS_CATEGORY_ICON")) { throw "Source validation failed: the supplied Status category artwork is not wired." }
if (!$source.Contains("BADGECORD_PREFERENCES_ALL_STATUSES_BADGECORD_ONLY_V122085") -or $source.Contains("BadgecordDiscordStatusSetting.updateSetting(next)")) { throw "Source validation failed: Preferences must only set Badgecord statuses." }
if (!$source.Contains("BADGECORD_STATUS_IDLE_ENGLISH_LABEL_V122082") -or !$source.Contains('label: "Idle"')) { throw "Source validation failed: the Away status must be labelled Idle in English." }
if (!$source.Contains("BADGECORD_PREFERENCES_ALL_STATUSES_BADGECORD_ONLY_V122085") -or !$source.Contains("BADGECORD_PREFERENCES_NONE_OPTION_V122085") -or !$source.Contains("Mobile Online") -or !$source.Contains("Do Not Disturb") -or !$source.Contains("None")) { throw "Source validation failed: Preferences must expose all Badgecord-only statuses and the None option." }
if (!$source.Contains("BADGECORD_NO_STATUS_HAS_NO_PROFILE_INDICATOR_V122085") -or !$source.Contains("None selected. The status icon has been removed from all Badgecord profiles.") -or !$source.Contains("BADGECORD_RESTRICTED_ACCOUNTS_HIDE_CUSTOM_STATUS_V122085")) { throw "Source validation failed: an empty or restricted Featured/Badgecord status must not render any profile indicator." }
if (!$source.Contains("BADGECORD_CUSTOM_STATUS_BADGECORD_ONLY_PROFILE_RENDER_V122085") -or !$source.Contains("BADGECORD_PUBLIC_CUSTOM_PROFILE_STATUS_V122085")) { throw "Source validation failed: Badgecord-only profile status rendering is missing." }
if (!$workerSource.Contains("BADGECORD_CUSTOM_PROFILE_STATUS_TABLE_AUTO_MIGRATION_V122085") -or !$workerSource.Contains("CUSTOM_PROFILE_STATUS_VALUES") -or !$workerSource.Contains("BADGECORD_CUSTOM_PROFILE_STATUS_BADGECORD_ONLY_SYNC_V122085")) { throw "Worker validation failed: six-state Badgecord-only status migration/sync is missing." }
if (!$source.Contains("Custom Badgecord Status") -or !$source.Contains("customStatusPolicyState") -or !$source.Contains('aria-label={`Custom Badgecord Status: ${state}`}')) { throw "Source validation failed: Custom Badgecord Status ON/OFF/LOCKED toggle is missing." }
if (!$source.Contains('BADGECORD_STATUS_TOGGLE_CYCLES_ONLY_ON_OFF_V122087') -or !$source.Contains('const nextState: BadgecordPolicyToggleState = state === "on" ? "off" : "on";') -or !$source.Contains('disabled={locked}')) { throw "Source validation failed: Custom Badgecord Status must switch only between ON and OFF, with LOCKED disabled." }
if (!$source.Contains('BADGECORD_STATUS_DEFAULT_OFF_MIGRATION_V122087') -or !$source.Contains('customStatusDefaultMigrated: true') -or !$source.Contains('SETTINGS_SCHEMA_VERSION = 19')) { throw "Source validation failed: one-time default OFF migration is missing." }
if (!$source.Contains('BADGECORD_PREFERENCES_NONE_USES_SWITCH_ACCOUNT_ARTWORK_V122087') -or !$source.Contains('BADGECORD_STATUS_ICONS[option.key]')) { throw "Source validation failed: the supplied Switch account artwork is not used by the None option." }
if (!$source.Contains('BADGECORD_V122087_STATUS_TOGGLE_NONE_ICON_AND_COMPACT_PREFERENCES') -or !$source.Contains('BADGECORD_ALL_SETTINGS_PAGES_EXTRA_SCROLL_100PX_V122089') -or !$source.Contains('BADGECORD_DECORATION_BADGE_NATURAL_WIDTH_V122089')) { throw "Source validation failed: v12.20.91 source markers are missing." }
if (!$source.Contains("BADGECORD_ALL_LOCKED_BADGE_ROWS_FULL_GRAYSCALE_V122082") -or !$source.Contains('filter: disabled ? "grayscale(1)" : "none"')) { throw "Source validation failed: locked standard badge rows are not fully greyed out." }
if (!$source.Contains("BADGECORD_GLOBAL_ACCESS_DEFAULT_ON_NO_FEATURED_GRANT_V122079") -or !$source.Contains("BADGECORD_MEMBER_BADGE_POLICY_ON_OVERRIDES_CATEGORY_V122079")) { throw "Source validation failed: global default-ON and member-specific badge policy behavior are missing." }
if (!$source.Contains("BADGECORD_BADGE_VARIANTS_SHARE_GROUP_ACCESS_POLICY_V122079") -or !$source.Contains("BADGECORD_PROFILE_CACHE_INVALIDATES_ON_BADGE_POLICY_V122079") -or !$source.Contains("BADGECORD_MEMBER_ON_OVERRIDES_FEATURE_GATE_V122079")) { throw "Source validation failed: group-wide variant policies, policy cache invalidation or Member ON category override are missing." }
if (!$workerSource.Contains("BADGECORD_BADGE_VARIANTS_SHARE_GROUP_ACCESS_POLICY_V122079") -or !$workerSource.Contains("badgePolicyKey(category, badgeId)") -or !$workerSource.Contains("badgeMemberPolicyState")) { throw "Worker validation failed: per-badge policies are not consistently enforced for every profile tier." }
if (!$workerSource.Contains("BADGECORD_MEMBER_ON_OVERRIDES_CATEGORY_FEATURE_V122079")) { throw "Worker validation failed: explicit Member ON must override that member's category feature switch." }
if (!$source.Contains("badge-access/global") -or !$source.Contains("badge-access/members/") -or !$source.Contains("BadgecordPolicyToggle")) { throw "Source validation failed: Staff badge access controls or endpoints are missing." }
if (!$source.Contains("BADGECORD_NAME_BADGES_KEEP_LOCKED_CATALOG_ROWS_V122081") -or !$source.Contains("BADGECORD_SERVER_BADGES_KEEP_LOCKED_CATALOG_ROWS_V122081") -or !$source.Contains("BADGECORD_LOCKED_NAME_AND_SERVER_CATALOG_ROWS_V122081")) { throw "Source validation failed: Name and Server Badge catalogues must remain visible with LOCKED toggles when access is unavailable." }
if (!$source.Contains("BADGECORD_SERVER_BADGE_ROW_SUPPORTS_LOCKED_TOGGLE_V122081") -or !$source.Contains("locked={locked}")) { throw "Source validation failed: Server Badge rows do not display the supplied LOCKED toggle artwork." }
if (!$workerSource.Contains("BADGECORD_BADGE_POLICY_TABLES_AUTO_MIGRATION_V122079") -or !$workerSource.Contains("badgecord_global_badge_access") -or !$workerSource.Contains("badgecord_member_badge_access")) { throw "Worker validation failed: global/member badge policy tables are missing." }
if (!$workerSource.Contains("/api/v1/badge-access/global") -or !$workerSource.Contains('badge-access\/members')) { throw "Worker validation failed: global/member badge access endpoints are missing." }
if (!$source.Contains('BADGECORD_MODERATOR_BADGE_COPY_V122046') -or !$source.Contains('"Badgecord Moderator"') -or !$source.Contains('"Member of the Badgecord Moderator program."') -or !$source.Contains('"badgecordModerator"')) { throw "Source validation failed: Moderator badge short/long descriptions or positional info label are incorrect." }
if (!$source.Contains('BADGECORD_DEVELOPER_MODERATOR_PROFILE_BADGES_V1230') -or !$source.Contains('id: "badgecord_developer"') -or !$source.Contains('id: "badgecord_moderator"') -or !$source.Contains('Develops Badgecord') -or !$source.Contains('Member of the Badgecord Moderator program.')) { throw "Source validation failed: Developer and Moderator profile badge catalogue entries are missing." }
if (!$source.Contains('BADGECORD_MODERATOR_CAN_CLEAR_WARNINGS_AND_TIMEOUTS_ONLY_V122035') -or !$source.Contains('function isBadgecordModerator') -or !$source.Contains('setModeratorRole') -or !$source.Contains('function clearWarning') -or !$source.Contains('action === "warn"') -or !$source.Contains('moderationView && timeoutActive') -or !$source.Contains('staffView && suspended')) { throw "Source validation failed: Moderator warn, timeout, suspend, warning/timeout removal and Staff-only suspension lift controls are missing." }
if (!$source.Contains('BADGECORD_DISABLED_TOGGLE_CUSTOM_ASSET_V1230') -or !$source.Contains('BADGECORD_DISABLED_TOGGLE_ICON')) { throw "Source validation failed: custom disabled toggle indicator is missing." }
if (!$source.Contains('BADGECORD_CUSTOM_IMAGE_TOGGLES_V122049') -or !$source.Contains('BADGECORD_TOGGLE_OFF_ICON') -or !$source.Contains('BADGECORD_TOGGLE_ON_ICON')) { throw "Source validation failed: ON/OFF toggle artwork is not wired." }
if (!$source.Contains('BADGECORD_CUSTOM_TOGGLE_USER_ARTWORK_V122077') -or !$source.Contains('const imageWidth = 56') -or !$source.Contains('const imageHeight = 28')) { throw "Source validation failed: exact supplied ON/OFF status toggle with LOCKED policy state is not used at the full native switch size." }
if (!$source.Contains('BADGECORD_THREE_STATE_TOGGLE_V122075') -or !$source.Contains('locked ? BADGECORD_DISABLED_TOGGLE_ICON') -or !$source.Contains('data-badgecord-toggle-state')) { throw "Source validation failed: ON/OFF/LOCKED toggle states are not wired." }
if (!$source.Contains('BADGECORD_MODERATOR_BADGE_SINGLE_PROVIDER_TOGGLEABLE_V122077') -or $source.Contains('addProfileBadge(badgecordModeratorRoleProfileBadge)') -or $source.Contains('const badgecordModeratorRoleProfileBadge')) { throw "Source validation failed: the Moderator badge must have one provider and a personal visibility switch." }
if (!$source.Contains('BADGECORD_THREE_STATE_NATIVE_EDITOR_LOCKS_V122075') -or !$source.Contains('locked={!fullNitro || row.managed || !row.editable}')) { throw "Source validation failed: Nitro and managed rows must use the LOCKED toggle artwork." }
if (!$source.Contains('BADGECORD_NATIVE_PROFILE_BADGE_SIZE_V122074') -or !$source.Contains('BADGECORD_NATIVE_BADGE_DIRECTORY_DETAILS_V122075') -or !$source.Contains('largeIconSrc: largeIcon') -or !$source.Contains('detail,') -or !$source.Contains('infoLabel,')) { throw "Source validation failed: native-sized profile badge details are missing." }
if (!$source.Contains('BADGECORD_FEATURED_PARTNER_AUTO_EQUIP_V122074') -or !$source.Contains('BADGECORD_NATIVE_EDITOR_ADDS_GRANTED_FEATURED_ROWS_V122074')) { throw "Source validation failed: Featured Partner grant visibility and native editor rows are missing." }
if (!$source.Contains('BADGECORD_WIDE_PILL_TOGGLE_ARTWORK_V122058') -or !$source.Contains('const imageWidth = 56;') -or !$source.Contains('const imageHeight = 28;') -or !$source.Contains('width: 56, minWidth: 56, height: 28')) { throw "Source validation failed: supplied ON/OFF status toggle with LOCKED policy state sizing is missing." }
if (!$source.Contains('BADGECORD_NATIVE_BADGE_EDITOR_REORDERS_CUSTOM_BADGES_V122062') -or !$source.Contains('function addBadgecordOnlyRowsToNativeEditor') -or !$source.Contains('badgecord-local-')) { throw "Source validation failed: Badgecord rows are not integrated into Discord's badge customization editor." }
if (!$source.Contains('BADGECORD_NATIVE_EDITOR_TEXT_NODE_DETECTION_V122070') -or !$source.Contains('BADGECORD_EDITOR_REFRESHES_WHEN_CARD_MOUNTS_V122070') -or !$source.Contains('BADGECORD_NATIVE_BADGE_EDITOR_CUSTOM_PANEL_V122072')) { throw "Source validation failed: the Customize Your Badges card detection and local Badgecord editor are missing." }
if (!$source.Contains('BADGECORD_EMBEDDED_BADGE_ICONS_FIRST_V122070') -or !$source.Contains('BADGECORD_NATIVE_PROFILE_BADGES_IN_INDIVIDUAL_PILLS_V122070') -or !$source.Contains('BADGECORD_REMOTE_PROFILE_BADGES_IN_INDIVIDUAL_PILLS_V122072')) { throw "Source validation failed: individual badge pills and local-first artwork resolution are missing." }
if (!$source.Contains('BADGECORD_NATIVE_EDITOR_TEXT_NODE_DETECTION_V122070') -or !$source.Contains('function hasRealFullNitroForBadgeOrdering') -or !$source.Contains('Number(user?.premiumType ?? user?.premium_type ?? 0) === 2') -or !$source.Contains('you (?:do not|don''t) have any badges')) { throw "Source validation failed: the empty Nitro badge editor must accept only accounts with real full Nitro." }
if (!$source.Contains('BADGECORD_EDITOR_RETAINS_OWNED_HIDDEN_ROWS_V122070') -or !$source.Contains('const hasEmptyBody = emptyBodyPattern.test(panelText)') -or !$source.Contains('syntheticGroupIds') -or !$source.Contains('data-badgecord-frame-fallback')) { throw "Source validation failed: native editor custom rows or profile frame fallback are missing." }
if (!$source.Contains('BADGECORD_REMOTE_PROFILE_BADGES_IN_INDIVIDUAL_PILLS_V122072') -or !$source.Contains('borderRadius: 8')) { throw "Source validation failed: profile badge row pill styling is missing." }
if (!$source.Contains('BADGECORD_NATIVE_PROFILE_BADGES_IN_INDIVIDUAL_PILLS_V122070') -or !$source.Contains('BADGECORD_REMOTE_PROFILE_BADGES_IN_INDIVIDUAL_PILLS_V122072') -or !$source.Contains('BADGECORD_REMOTE_PROFILE_OUTER_HOST_TRANSPARENT_PER_LINE_PILLS_V122070')) { throw "Source validation failed: profile badges must render as separate pill rows, never one shared bar." }
if (!$source.Contains('BADGECORD_NATIVE_PROFILE_MULTILINE_FALLBACK_PRESERVES_SEPARATE_ROWS_V122072') -or !$source.Contains('visualLineCenters.length >= 2 && !hasIndividualRows')) { throw "Source validation failed: multiline native rows must not collapse into one long bar." }
if (!$source.Contains('BADGECORD_NATIVE_BADGE_EDITOR_CUSTOM_PANEL_V122072') -or !$source.Contains('function BadgecordNativeBadgeEditorAugmentation') -or !$source.Contains('mountBadgecordNativeBadgeEditorAugmentation')) { throw "Source validation failed: the local Badgecord badge editor augmentation is missing." }
if (!$source.Contains('BADGECORD_REMOTE_PROFILE_NOT_GATED_BY_VIEWER_TOGGLE_V122072')) { throw "Source validation failed: remote public badges must not be hidden by the viewer's local toggle." }
if (!$source.Contains('BADGECORD_REMOTE_BADGE_IMAGES_TRY_ALL_CACHED_SOURCES_V122072') -or !$source.Contains('backups={iconCandidates.slice(1, -1)}')) { throw "Source validation failed: remote badge icons must try cached and CDN sources before the fallback." }
if (!$source.Contains('BADGECORD_NATIVE_PROFILE_BADGE_SIZE_V122074') -or !$source.Contains('buildBadgecordNativeProfileBadge') -or !$source.Contains('largeIconSrc: largeIcon') -or !$source.Contains('description,') -or !$source.Contains('detail,') -or !$source.Contains('infoLabel,')) { throw "Source validation failed: native profile badge dimensions and native directory details are missing." }
if (!$source.Contains('BADGECORD_NATIVE_PROFILE_CLICK_NOT_OVERRIDDEN') -or !$source.Contains('BADGECORD_NATIVE_BADGEAPI_REMOTE_PROFILES_V122074') -or !$source.Contains('const remoteProfileBadges: BadgeVariant[] = [];') -or !$source.Contains('getBadges: ({ userId }) =>')) { throw "Source validation failed: remote profile badges must use the native ProfileBadge provider and must not override Discord's details interaction." }
if ($source.Contains('width: "18px"') -or $source.Contains('["width", "18px"]')) { throw "Source validation failed: native profile badge dimensions must not be forced to 18px." }
if (!$source.Contains('BADGECORD_DIRECT_CUSTOM_BADGE_ARTWORK_V122072') -or !$source.Contains('BADGECORD_NATIVE_PROFILE_ICON_FALLBACK_HANDLER_V122072')) { throw "Source validation failed: custom badge artwork and native image fallbacks are missing." }
if (!$source.Contains('directoryOwned = nativeOwnedVariantForGroup') -or !$source.Contains('!element.contains(browseButton)') -or !$source.Contains('insertBefore(host, found.browseButton)')) { throw "Source validation failed: the editor must include directory-owned badges and preserve Discord's browse action." }
if (!$source.Contains('BADGECORD_CUSTOM_BADGES_PUBLICLY_VISIBLE_ACROSS_ACCOUNTS_V122066') -or !$source.Contains('BADGECORD_REMOTE_PROFILE_NOT_GATED_BY_VIEWER_TOGGLE_V122072')) { throw "Source validation failed: remote public badges must not depend on the viewer's local Custom Badges toggle." }
if (!$source.Contains('BADGECORD_STAFF_IS_FEATURED_PROFILE_BADGE_NOT_NAME_BADGE_V122066') -or $source.Substring($source.IndexOf('const NAME_BADGES:'), $source.IndexOf('interface ServerBadgeDefinition') - $source.IndexOf('const NAME_BADGES:')).Contains('badgecord_staff')) { throw "Source validation failed: Staff must be a Featured profile badge, not a Name Badge." }
if (!$source.Contains('BADGECORD_BADGE_SETTINGS_NO_ADJACENT_ARROW_CONTROLS_V122062') -or $source.Contains('Move earlier in profile') -or $source.Contains('Move later in profile') -or $source.Contains('Use the ↑ and ↓ controls')) { throw "Source validation failed: obsolete per-badge arrow controls are still present." }
if (!$source.Contains('BADGECORD_NATIVE_BADGE_EDITOR_REORDERS_CUSTOM_BADGES_V122062') -or !$source.Contains('reorderBadgecordRowsWithinNativeEditor') -or !$source.Contains('saveLocalBadgeSettings')) { throw "Source validation failed: the native profile badge editor ordering flow is missing." }
if ($source.Contains('To change badge order, open your profile') -or $source.Contains('choose “Passe deine Abzeichen an”')) { throw "Source validation failed: the removed badge-order helper hint is still present." }
if (!$source.Contains('BADGECORD_BADGES_CATEGORY_ARTWORK_V122049') -or !$source.Contains('BADGECORD_BADGES_CATEGORY_ICON')) { throw "Source validation failed: the Badges-category icon is not wired." }
if (!$source.Contains('BADGECORD_ACCOUNT_AGE_SEED_HIGH_RES_FALLBACK_V122049')) { throw "Source validation failed: Account Age Seed high-resolution fallback is missing." }
if (!$source.Contains('BADGECORD_ACCOUNT_AGE_CDN_SVG_ASSETS_V122054') -or !$source.Contains('ACCOUNT_AGE_ICON_URLS') -or !$source.Contains('ACCOUNT_AGE_ICON_URLS')) { throw "Source validation failed: complete Account Age CDN SVG assets are missing." }
if (!$source.Contains('BADGECORD_ACCOUNT_AGE_TIER_SPECIFIC_FALLBACK_V122060') -or !$source.Contains('getAccountAgeArtwork(item)')) { throw "Source validation failed: Account Age fallbacks must use the correct artwork for each year." }
if (!$source.Contains('BADGECORD_ACCOUNT_AGE_LOCAL_ARTWORK_FIRST_V122062') -or !$source.Contains('EXTRA_BADGE_ASSETS[assetKey]') -or !$source.Contains('genericVectorFallbackIcon(selectedVariant, 64)')) { throw "Source validation failed: Account Age must use locally embedded artwork with a visible image fallback." }
$accountAgeAssetKeys = @('account_age_seed','account_age_sprout','account_age_bud','account_age_sapling','account_age_blossom','account_age_redwood','account_age_sequoia','account_age_bristlecone','account_age_stromatolite','account_age_primordial')
foreach ($accountAgeKey in $accountAgeAssetKeys) {
    if (!$installerScript.Contains("Key='$accountAgeKey'")) { throw "Installer validation failed: Account Age artwork source is missing for $accountAgeKey." }
}
if (!$source.Contains('BADGECORD_RESTORE_ALL_DIRECTORY_ARTWORK_V122062')) { throw "Source validation failed: Discord Badge Directory artwork must be preserved." }
if (!$source.Contains('BADGECORD_UI_LANGUAGE_FORCED_ENGLISH_V122062')) { throw "Source validation failed: Badgecord UI language must be English." }
if ($source.Contains('To change badge order, open your profile')) { throw "Source validation failed: obsolete profile-order helper hint must be removed." }
if (!$source.Contains('BADGECORD_LAST_MEADOW_EMBEDDED_ASSET_V122054')) { throw "Source validation failed: Last Meadow Online embedded artwork mapping is missing." }
if (!$source.Contains('BADGECORD_REMOTE_SUSPENSION_MARKER_V122056') -or !$source.Contains('isSuspended: member.isSuspended === true')) { throw "Source validation failed: public suspension state mapping is missing." }
if (!$source.Contains('BADGECORD_PROFILE_COLUMN_HOST_PRIORITY_V122057') -or !$source.Contains('grid-column:auto')) { throw "Source validation failed: profile badge rows must stay inside the local profile content column." }
if (!$source.Contains('BADGECORD_MODERATOR_BADGE_SHORT_INFO_LABEL_V122057') -or !$source.Contains('infoLabel?: string') -or !$source.Contains('"badgecordModerator"') -or !$source.Contains('"Badgecord Moderator"')) { throw "Source validation failed: Moderator badge short description is missing." }
if (!$source.Contains('BADGECORD_MODERATOR_BADGE_SINGLE_PROVIDER_TOGGLEABLE_V122077') -or !$source.Contains('!state.hiddenBadgeFamilies.includes("badgecord_moderator")')) { throw "Source validation failed: Moderator role badge visibility must be independently toggleable." }
if (!$source.Contains('BADGECORD_PUBLIC_DECORATIONS_NO_VIEWER_SESSION_V122060')) { throw "Source validation failed: remote public decorations must load without a viewer Badgecord session." }
if (!$source.Contains('BADGECORD_PUBLIC_BADGE_DIRECTORY_SYNC_V122029') -or !$source.Contains('function publishBadgecordPublicDecorations') -or !$source.Contains('/api/v1/me/decorations')) { throw "Source validation failed: authenticated public badge selection publishing is missing." }
if (!$source.Contains('BADGECORD_PUBLIC_BADGES_PROFILE_CHAT_MEMBER_V122029') -or !$source.Contains('function getBadgecordDecorationsForUser') -or !$source.Contains('/api/v1/public/decorations')) { throw "Source validation failed: shared public profile/name/server badge directory is missing." }
if (!$source.Contains('BADGECORD_REMOTE_PROFILE_ID_AVATAR_URL_FALLBACK_V122048') -or !$source.Contains('function getProfileRootUserId')) { throw "Source validation failed: remote profile user ID fallback is missing." }
if (!$source.Contains('BADGECORD_REMOTE_PROFILE_ID_AUTHORITATIVE_V122051') -or !$source.Contains('BADGECORD_PROFILE_ROW_CONTENT_HOST_WIDTH_AWARE_V122051')) { throw "Source validation failed: remote profile identity and safe full-width row placement are missing." }
if (!$source.Contains('BADGECORD_NATIVE_PROFILE_LAYOUT_PRESERVED_V122051') -or !$source.Contains('BADGECORD_NATIVE_PROFILE_MULTILINE_FALLBACK_PRESERVES_SEPARATE_ROWS_V122072')) { throw "Source validation failed: Discord-native layout must preserve individually styled multiline badge rows." }
if (!$source.Contains('BADGECORD_PROFILE_ROOTS_INNERMOST_V122052')) { throw "Source validation failed: compact and nested profile roots must be resolved to the innermost matching surface." }
if (!$source.Contains('BADGECORD_CHAT_SIDEBAR_PROFILE_ROOTS_V122060') -or !$source.Contains('BADGECORD_CHAT_SIDEBAR_USERNAME_SELECTORS_V122060')) { throw "Source validation failed: chat-side profile sidebar roots and username targets are missing." }
if (!$source.Contains('BADGECORD_CHAT_SIDEBAR_ASIDE_ROOTS_V122061') -or !$source.Contains('aside:has([class*="user-profile-sidebar" i])')) { throw "Source validation failed: the chat-side profile aside wrapper is not discovered." }
if (!$source.Contains('BADGECORD_CHAT_SIDEBAR_HEADING_TARGETS_V122061') -or !$source.Contains('[class*="user-profile-sidebar" i] [role="heading"]') -or !$source.Contains('[class*="user-profile-sidebar" i] h2')) { throw "Source validation failed: the chat-side profile display-name heading is not targeted." }
if (!$source.Contains('BADGECORD_ACCOUNT_AGE_EXACT_TIER_ARTWORK_V122062')) { throw "Source validation failed: exact per-year Account Age artwork marker is missing." }
if (!$source.Contains('BADGECORD_PROFILE_HOVER_POINTER_EVENTS_V122051')) { throw "Source validation failed: profile badge hover pointer handlers are missing." }
if (!$source.Contains('BADGECORD_PUBLIC_DECORATIONS_SYNC_RETRY_V122048') -or !$source.Contains('lastPublishedDecorationAt')) { throw "Source validation failed: public badge selections must retry after reconnects and backend resets." }
if (!$source.Contains('BADGECORD_CONTENT_CREATOR_LABEL_FORCED_V122048') -or !$source.Contains('if (group.id === "youtube_creator") return "Content Creator";')) { throw "Source validation failed: Content Creator settings name override is missing." }
if (!$source.Contains('BADGECORD_SERVER_BADGES_PROFILE_NO_NATIVE_TAG_FALLBACK_V122048') -or !$source.Contains('const hasNativeServerTag = Boolean(serverTagNode?.parentElement);')) { throw "Source validation failed: Server Badges must remain visible on profiles without a native Discord server tag." }
if (!$source.Contains('BADGECORD_MEMBER_LIST_PUBLIC_DIRECTORY_REACTIVE_V122029') -or !$source.Contains('BADGECORD_PUBLIC_BADGE_DIRECTORY_EVENT')) { throw "Source validation failed: already-open member lists must refresh when public badges change." }
if (!$source.Contains('BADGECORD_HOVERCARD_BODY_PORTAL_ALL_SURFACES_V122029') -or !$source.Contains('function BadgecordHoverTrigger(') -or !$source.Contains('createPortal(')) { throw "Source validation failed: body-portal hovercards for profile, chat and member-list badges are missing." }
if (!$source.Contains('ReactDOM, RestAPI') -or !$source.Contains('ReactDOM.createPortal(') -or $source.Contains('from "react-dom"')) { throw "Source validation failed: hovercard portals must use Vencord ReactDOM from @webpack/common; direct react-dom imports are not supported." }
if (!$source.Contains('BADGECORD_FEATURED_ONLY_ITEM_GRANTS_V122023') -or !$source.Contains('function canUseNetworkBadge(')) { throw "Source validation failed: per-badge Network access checks are missing." }
if (!$source.Contains('BADGECORD_FEATURED_ONLY_ACCESS_SELECTION_V122023') -or !$source.Contains('entries: BADGE_GROUPS.filter(group => group.section === "featured")') -or !$source.Contains('entries: NAME_BADGES.filter(badge => badge.section === "featured")') -or !$source.Contains('entries: SERVER_BADGES.filter(badge => badge.section === "featured")') -or !$source.Contains('BADGECORD_MODERATOR_INHERITS_STANDARD_BADGE_ACCESS_V122055') -or !$source.Contains('feature === "badges" || feature === "nameBadges" || feature === "serverBadges"') -or !$source.Contains('BADGECORD_MODERATOR_STANDARD_ACCESS_RESTORATION_V122055')) { throw "Source validation failed: Featured item grants must stay separate while Moderators inherit the three standard badge categories." }
if (!$source.Contains('BADGECORD_CONTENT_CREATOR_RARITY_RARE_V122056') -or !$source.Contains('BadgeRarity.RARE')) { throw "Source validation failed: Content Creator must be Rare." }
if (!$source.Contains('BADGECORD_PARTNER_FEATURED_PROFILE_BADGE_V122056') -or !$source.Contains('id: "badgecord_partner"') -or !$source.Contains('Badgecord Partner') -or !$source.Contains('A Member of the Badgecord Partner program.')) { throw "Source validation failed: Badgecord Partner Featured profile badge and copy are missing." }
if (!$source.Contains('BADGECORD_SUSPENDED_SYSTEM_BADGE_RESERVED_V122056') -or !$source.Contains('BADGECORD_SUSPENDED_SYSTEM_BADGE_FIRST_SLOT_V122056') -or !$source.Contains('BadgePosition.START') -or !$source.Contains('Account Suspendet') -or !$source.Contains('this Account got suspendet from using Badgecord')) { throw "Source validation failed: non-grantable first-slot suspension system badge is missing." }
if (!$source.Contains('BADGECORD_YOUTUBE_CREATOR_PROFILE_BADGE_V122024') -or !$source.Contains('id: "youtube_creator"') -or !$source.Contains('name: "Content Creator"') -or !$source.Contains('He has many Eyes') -or !$source.Contains('A verified Content Creator.')) { throw "Source validation failed: Content Creator must be a Featured profile Badge, not a Name Badge." }
if (!$source.Contains('YOUTUBE_CREATOR_BADGE_ICON') -or !$source.Contains('YOUTUBE_CREATOR_BADGE_ARTWORK') -or !$source.Contains('BADGECORD_FEATURED_BADGE_ARTWORK_ASSET_V122023')) { throw "Source validation failed: YouTube Creator local icon/artwork assets are not wired." }
if (!$source.Contains('BADGECORD_NAME_DECORATIONS_ORGANIZED_INLINE_V122024') -or !$source.Contains('BADGECORD_HOVERCARD_NATIVE_TITLE_FALLBACK_V122024')) { throw "Source validation failed: inline name layout and Name/Server hover fallback are missing." }
if (!$source.Contains('BADGECORD_SETTINGS_NAV_FIXED_INNER_BADGE_SCROLL_V122024') -or !$source.Contains('data-badgecord-badge-list-scroll="true"')) { throw "Source validation failed: fixed Badgecord navigation / inner badge list scrolling is missing." }
if (!$source.Contains('BADGECORD_PREFERENCES_ALL_STATUSES_BADGECORD_ONLY_V122085') -or !$source.Contains('BADGECORD_NO_STATUS_HAS_NO_PROFILE_INDICATOR_V122085') -or !$source.Contains('BADGECORD_CUSTOM_STATUS_BADGECORD_ONLY_PROFILE_RENDER_V122085')) { throw "Source validation failed: Preferences must publish Badgecord-only profile statuses and must not change Discord presence or avatar UI." }
if (!$source.Contains('BADGECORD_PREFERENCES_STATUS_OPTIONS_NO_DESCRIPTIONS_V122087') -or $source.Contains('Selected status:') -or $source.Contains('All statuses in Preferences are custom Badgecord profile statuses.')) { throw "Source validation failed: redundant Preferences helper text must remain removed." }
if (!$source.Contains('BADGECORD_VARIANT_DROPDOWN_ONE_AT_A_TIME_PORTAL_V122085') -or !$source.Contains('ReactDOM.createPortal(') -or !$source.Contains('overscrollBehavior: "contain"')) { throw "Source validation failed: only one badge dropdown may open and its portal must stay inside the viewport." }
if (!$source.Contains('BADGECORD_NATIVE_BADGE_EDITOR_REORDERS_CUSTOM_BADGES_V122062') -or !$source.Contains('function addBadgecordOnlyRowsToNativeEditor(') -or !$source.Contains('function saveLocalBadgeSettings(') -or !$source.Contains('function isOwnBadgeSettingsUrl(') -or !$source.Contains('badgeDisplayOrder')) { throw "Source validation failed: native badge editor ordering and local save interception are missing." }
if (!$source.Contains('BADGECORD_SELF_PROFILE_ID_FALLBACK_V122025') -or !$source.Contains('resolvedProfileUserId')) { throw "Source validation failed: own-profile Staff badge fallback is missing." }
if (!$source.Contains('BADGECORD_PROFILE_NAME_GAP_REDUCED_TO_4PX_V122026') -or !$source.Contains('margin:0 0 0 4px')) { throw "Source validation failed: profile name badge gap must be reduced to 4px." }
if (!$source.Contains('BADGECORD_SERVER_BADGES_CROWN_NEW_HERE_V122028') -or !$source.Contains('id: "server_owner"') -or !$source.Contains('id: "im_new_here"') -or !$source.Contains('function serverBadgeArtworkSvg(')) { throw "Source validation failed: Server Owner and I'm New Here catalogue entries and their artwork are missing." }
if (!$source.Contains('BADGECORD_MY_BADGES_APPROVED_SELF_PUBLICATIONS_ONLY_V122034') -or $source.Contains('Only custom badges that you published yourself and Badgecord Staff approved belong here.')) { throw "Source validation failed: the redundant My Badges helper description must stay removed." }
if (!$source.Contains('BADGECORD_CHAT_USERNAME_BADGE_GAP_5PX_V122027') -or !$source.Contains('margin:0 0 0 5px') -or !$source.Contains('BADGECORD_MEMBER_LIST_USERNAME_BADGE_GAP_5PX_V122027') -or !$source.Contains('marginLeft: "5px"')) { throw "Source validation failed: chat/member-list username badge gap must be 5px." }
if (!$source.Contains('find: "UserProfileBadgeListRows"') -or !$source.Contains('BADGECORD_PROFILE_BADGE_CAP_REMOVED_V122053') -or !$source.Contains('replace: "let $1=!1,$4=$1?Math.max("')) { throw "Source validation failed: Discord's pre-render +N cap must be disabled so every registered profile badge can render." }
if (!$source.Contains('YOUTUBE_CREATOR_BADGE_ICON') -or !$source.Contains('YOUTUBE_CREATOR_BADGE_ARTWORK') -or !$source.Contains('BADGECORD_FEATURED_BADGE_ARTWORK_ASSET_V122023')) { throw "Source validation failed: YouTube Creator icon/artwork assets are not wired." }
if (!$source.Contains('BADGECORD_PER_BADGE_ACCESS_EDITOR_V122022') -or !$source.Contains('Save badge access') -or !$source.Contains('onSave(draft)') -or !$source.Contains('body: { badgeAccess }')) { throw "Source validation failed: Staff/Owner individual badge selection UI is missing." }
if (!$source.Contains('BADGECORD_PER_BADGE_ACCESS_CATALOG_PROFILE_V122024') -or !$source.Contains('BADGECORD_PER_BADGE_ACCESS_CATALOG_NAME_V122024') -or !$source.Contains('BADGECORD_PER_BADGE_ACCESS_CATALOG_SERVER_V122024')) { throw "Source validation failed: per-badge profile/name/server catalog IDs are missing." }
if (!$source.Contains('BADGECORD_NETWORK_INPUT_STYLE_DEFINED_V122020') -or !$source.Contains('const networkInputStyle: React.CSSProperties')) { throw "Source validation failed: the Staff/Users shared input style is missing." }
if (!$source.Contains('BADGECORD_STAFF_BADGE_GLOBAL_VISIBILITY_V122020') -or !$source.Contains('isBadgecordStaffBadgeVisibleForUser')) { throw "Source validation failed: Staff badge global visibility gate is missing." }
if (!$source.Contains('BADGECORD_STAFF_BADGE_VISIBILITY_PREF_V122033')) { throw "Source validation failed: personal Staff badge visibility preference is missing." }
if (!$source.Contains('BADGECORD_SETTINGS_NAV_LEFT_UNDER_TITLE_FULL_CONTENT_V122037') -or !$source.Contains('BADGECORD_WARNING_HISTORY_AND_CLEAR_ACTION_V122035')) { throw "Source validation failed: left-side navigation, warning history controls, avatar-row preservation or title-edge alignment are missing." }
if (!$source.Contains('BADGECORD_NEVER_MODIFIES_DISCORD_AVATAR_DOM_V122040') -or !$source.Contains('BADGECORD_MESSAGE_NAME_TARGET_MUST_NOT_CONTAIN_AVATAR_V122040') -or !$source.Contains('BADGECORD_CUSTOM_STATUS_BADGECORD_ONLY_PROFILE_RENDER_V122085')) { throw "Source validation failed: Badgecord must not modify the Discord avatar or native presence UI." }
if (!$source.Contains('BADGECORD_MESSAGE_BADGES_DO_NOT_MUTATE_AVATAR_HEADER_ROW_V122038') -or !$source.Contains('BADGECORD_SETTINGS_ROOT_ALIGN_TO_DISCORD_TITLE_AND_CONTENT_EDGE_V122038') -or !$source.Contains('BADGECORD_SETTINGS_NAV_SELECTED_ITEM_ROOMY_V122038')) { throw "Source validation failed: avatar-safe message badge placement or expanded title-aligned settings layout is missing." }
if (!$source.Contains('BADGECORD_BADGE_LIST_FULL_LENGTH_OUTER_SCROLL_V122039') -or !$source.Contains('BADGECORD_OWNER_PRESENTED_AS_STAFF_V122039')) { throw "Source validation failed: full-length badge-list scrolling or public Owner-as-Staff label is missing." }
if (!$source.Contains('BADGECORD_SETTINGS_UNIVERSAL_BOTTOM_SCROLL_SPACE_100PX_V122047') -or !$source.Contains('padding-bottom: 100px !important') -or !$source.Contains('scroll-padding-bottom: 100px !important') -or !$source.Contains('BADGECORD_BADGE_LIST_USES_SHARED_SETTINGS_SCROLL_V122047')) { throw "Source validation failed: all Badgecord settings pages must use 100px of shared bottom scroll space." }

if (!$source.Contains('BADGECORD_MODERATOR_FEATURED_UNLOCKED_BY_TEAM_V122035') -or !$source.Contains('BADGECORD_MODERATOR_IN_STAFF_FEATURED_GRANTS_V122035') -or !$source.Contains('BADGECORD_MODERATOR_ROLE_FEATURED_EXCEPTION_V122035')) { throw "Source validation failed: the Featured Moderator badge must be grantable by Staff and equipable by the Moderator role." }
if (!$source.Contains('addProfileBadge(badgecordSuspendedSystemProfileBadge)') -or !$source.Contains('removeProfileBadge(badgecordSuspendedSystemProfileBadge)')) { throw "Source validation failed: suspension system badge provider must be registered and cleaned up." }
if (!$source.Contains('BADGECORD_MODERATOR_BADGE_SINGLE_PROVIDER_TOGGLEABLE_V122077') -or $source.Contains('addProfileBadge(badgecordModeratorRoleProfileBadge)') -or $source.Contains('const badgecordModeratorRoleProfileBadge') -or !$source.Contains('BADGECORD_MODERATOR_ROLE_AUTO_REFRESH_V122041')) { throw "Source validation failed: Moderator must use one native profile provider, remain grantable by Staff, and preserve role refresh." }
if (!$source.Contains('BADGECORD_TEAM_DIRECTORY_SHOWS_MODERATOR_ROLE_V122035') -or !$source.Contains('member.role === "moderator" ? "MODERATOR"')) { throw "Source validation failed: Moderators must be listed with the Moderator role, not Staff." }
if (!$source.Contains('BADGECORD_SERVER_BADGE_OFFICIAL_ARTWORK_V122034') -or !$source.Contains('return SERVER_BADGE_ASSETS[badge.assetKey] ?? serverBadgeSvg(badge);')) { throw "Source validation failed: Server Owner and New Here must use their cached source artwork." }
if (!$source.Contains('BADGECORD_USER_ASSETS_ALPHA_TRIMMED_V122034')) { throw "Source validation failed: asset scaling comment is missing." }
if (!$source.Contains('BADGECORD_NEVER_MODIFIES_DISCORD_AVATAR_DOM_V122040') -or $source.Contains('const avatarTargets = document.querySelectorAll<HTMLElement>') -or $source.Contains('applyCustomStatusIndicators') -or $source.Contains('host.style.position = "relative"')) { throw "Source validation failed: avatar-mutating custom status code must be removed." }
if (!$source.Contains('BADGECORD_REMOTE_PROFILE_BADGES_DEDICATED_ROW_V122033')) { throw "Source validation failed: normal/profile badges must be in a separate profile row, not beside the username." }
if (!$source.Contains('BADGECORD_CHAT_PROFILE_BADGES_EXCLUDED_V122033')) { throw "Source validation failed: normal/profile badges must not render in chat/member name strips." }
if (!$source.Contains('BADGECORD_STAFF_BADGE_GLOBAL_REFRESH_V122020') -or !$source.Contains('window.setInterval') -or !$source.Contains('cache: "no-store"')) { throw "Source validation failed: global Staff badge state refresh and cache bypass are missing." }
if (!$source.Contains('BADGECORD_SETTINGS_CATEGORY_USER_ICON_V122020') -or !$source.Contains('BADGECORD_CATEGORY_ICON')) { throw "Source validation failed: the supplied Badgecord settings category icon is not wired into the plugin." }
if ([regex]::Matches($source, 'function\s+getUserProfileStore\s*\(').Count -ne 1 -or $source.Contains('findStoreLazy')) { throw "Source validation failed: the safe direct UserProfileStore resolver is missing or a lazy proxy remains." }
if (!$source.Contains('BADGECORD_STAFF_BADGE_REQUIRES_FEATURED_AND_BADGES_ACCESS_V122066') -or !$source.Contains('canUseNetworkFeature("badges")') -or !$source.Contains('canUseNetworkFeature("featured")') -or !$source.Contains('canUseFeaturedBadge("badges", "badgecord_staff")')) { throw "Source validation failed: Badgecord Staff must be a server-issued Featured profile badge under Badges access." }
if (!$source.Contains('BADGECORD_FEATURED_PERMISSION_GATE') -or !$source.Contains('fieldset disabled={!hasFeaturedAccess}')) { throw "Source validation failed: Featured categories must be permission-gated." }
if (!$source.Contains('user.role === "owner"') -or !$source.Contains('Always enabled')) { throw "Source validation failed: Owner feature access must remain server-controlled and permanently enabled." }
if (!$source.Contains('BADGECORD_NETWORK_API_BASE = "https://j084zpcebg.apps.bot-hosting.cloud"')) { throw "Source validation failed: the fixed Badgecord Network endpoint is missing." }
if (!$source.Contains('BADGECORD_OWNER_HAS_ALL_BADGE_CATALOGUE_ENTITLEMENTS_V122042') -or !$source.Contains('const ownedIds = ownerAccount') -or !$source.Contains('Owner has every catalogue entitlement')) { throw "Source validation failed: Owner must have every badge catalogue entitlement without an Owner label." }
if (!$source.Contains('BADGECORD_VIRTUAL_SYSTEM_ACCOUNT_REMOVED_V122045') -or $source.Contains('createBadgecordSystemAccount') -or $source.Contains('/api/v1/system/inbox') -or $source.Contains('BadgecordSystemInboxChat')) { throw "Source validation failed: the removed virtual Badgecord system account must not be present in the client." }
if ($source.Contains('return <div role="dialog" aria-modal="true" aria-label="Badgecord system direct message"') -or $source.Contains('gridTemplateColumns: "minmax(220px, 280px) minmax(0, 1fr)"') -or $source.Contains('badgecord-system-dm-overlay')) { throw "Source validation failed: the old standalone fullscreen DM window must not be present." }
if ($source.Contains('Badgecord Network API URL') -or $source.Contains('Save API URL') -or $source.Contains('badgecord-network-api')) { throw "Source validation failed: the manual API URL input must not be present." }
if (!$source.Contains('Account connected. You can now receive Badgecord Badges!')) { throw "Source validation failed: connected Account confirmation text is missing." }
if (!$source.Contains('BADGECORD_ACCOUNT_CONNECT_INLINE_LAYOUT_V12206') -or !$source.Contains('BADGECORD_ACCOUNT_CONNECT_NO_DECORATIVE_IMAGE_V12206')) { throw "Source validation failed: Account text and Connect button layout is missing." }
if (!$source.Contains('Connect your Discord Account to the Badgecord Network to receive Badgecord Badges and use Discord badges.')) { throw "Source validation failed: Account connection information is missing." }
if (!$source.Contains('/api/v1/auth/browser/start') -or !$source.Contains('/api/v1/auth/browser/poll') -or !$source.Contains('nativeBridge.openExternal')) { throw "Source validation failed: secure browser sign-in hand-off is missing." }
if (!$source.Contains('BADGECORD_NETWORK_FETCH_DIAGNOSTICS_V12207') -or !$source.Contains('Discord page origin:')) { throw "Source validation failed: secret-safe network diagnostics are missing." }
if (!$source.Contains('BADGECORD_DATASTORE_SESSION_V12210') -or !$source.Contains('getNetworkSessionStorageKey(accountId)') -or !$source.Contains('DataStore.get<string>(accountKey)') -or !$source.Contains('DataStore.set(accountKey')) { throw "Source validation failed: persistent per-account Vencord DataStore session storage is missing." }
if (!$source.Contains('await setNetworkSessionToken(result.token, connectAccountId)') -or !$source.Contains('Vencord DataStore did not confirm the saved Badgecord account session')) { throw "Source validation failed: interactive sign-in must save and verify the token under the originating Discord account." }
if (!$source.Contains('BADGECORD_OAUTH_AUTHORIZED_USER_MUST_MATCH_ACTIVE_ACCOUNT_V122021') -or !$source.Contains('authorizedAccountId !== connectAccountId')) { throw "Source validation failed: the browser OAuth account must match the active Discord account." }
if (!$source.Contains('BADGECORD_LEGACY_SESSION_KEYS_CLEANED_V122021')) { throw "Source validation failed: legacy shared session keys must be removed after one-time account migration." }
if ($source.Contains('window.localStorage.setItem(BADGECORD_NETWORK_SESSION_KEY')) { throw "Source validation failed: session persistence must not depend on renderer localStorage." }
if (!$source.Contains('DataStore.set(getNetworkSessionStorageKey(accountId)') -and !$source.Contains('DataStore.set(accountKey')) { throw "Source validation failed: account-specific sessions must be stored under per-user DataStore keys." }
if (!$source.Contains('BADGECORD_SINGLE_SETTINGS_CATEGORY_V12209') -or !$source.Contains('BADGECORD_REGISTER_SINGLE_SETTINGS_CATEGORY_V12209') -or !$source.Contains('Component: BadgecordSettingsPage') -or !$source.Contains('title: "Badgecord"')) { throw "Source validation failed: Badgecord must have one settings category named Badgecord." }
if (!$source.Contains('BADGECORD_NAME_BADGES_BEFORE_SERVER_BADGES_V12209')) { throw "Source validation failed: Name Badges must render before Server Badges." }
if (!$source.Contains('BADGECORD_FEATURED_AFTER_NORMAL_V12209')) { throw "Source validation failed: Featured sections must follow normal badge categories." }
if (!$source.Contains('BADGECORD_MESSAGE_DECORATION_ANCHOR_ONLY_V12211') -or !$source.Contains('BADGECORD_MESSAGE_BADGES_ONE_INLINE_ROW_V12211') -or !$source.Contains('BADGECORD_MESSAGE_BADGE_HOST_INLINE_V12211')) { throw "Source validation failed: message Name/Server badges must share one inline host before the native guild tag." }
if ($source.Contains('function MessageServerBadgesForUser(')) { throw "Source validation failed: the obsolete separate server badge message row is still present." }
if (!$source.Contains('BADGECORD_TOOLTIP_CENTERING_HARDENED_V12211') -or !$source.Contains('tooltipContentClassName="badgecord-profile-tooltip-content"') -or !$source.Contains('textAlignLast: "center"')) { throw "Source validation failed: centered tooltip layout is missing." }
if (!$source.Contains('BADGECORD_PROFILE_POPUP_LATE_AVATAR_REFRESH_V122050') -or !$source.Contains('BADGECORD_REMOTE_PROFILE_BADGES_SMALL_AND_FULL_PROFILE_ROW_V122050')) { throw "Source validation failed: remote small/full profile badge rendering and late avatar identity refresh are missing." }
if (!$source.Contains('BADGECORD_PROFILE_NAME_LEAF_SELECTOR_V12211') -or !$source.Contains('BADGECORD_PROFILE_NAME_BADGES_INLINE_ONLY_V12211') -or !$source.Contains('BADGECORD_NATIVE_DISCORD_BADGES_PRESERVED_FOR_UNREGISTERED_USERS_V122052')) { throw "Source validation failed: profile Name Badges must be inline and only Badgecord-participating remote profiles may replace native Profile Badges." }
if (!$source.Contains('BADGECORD_PROFILE_NAME_BADGE_SIBLING_ROW_V12211') -or !$source.Contains('findInlineProfileNameBadgePlacement')) { throw "Source validation failed: profile Name Badges must be inserted as inline siblings of the username." }
if (!$source.Contains('find: "UserProfileBadgeListRows"') -or !$source.Contains('BADGECORD_PROFILE_BADGE_CAP_REMOVED_V122053') -or !$source.Contains('replace: "let $1=!1,$4=$1?Math.max("')) { throw "Source validation failed: Discord's pre-render +N cap must be disabled so every registered profile badge can render." }
if (!$source.Contains('BADGECORD_TOOLTIP_CONTENT_CENTERED_V12211')) { throw "Source validation failed: tooltip card content must be centered." }
$profileApply = [regex]::Match($source, '(?s)function applyProfileNameBadges\(\).*?\n}').Value
if (!$profileApply -or !$profileApply.Contains('BADGECORD_NATIVE_PROFILE_LAYOUT_PRESERVED_V122051') -or !$profileApply.Contains('BADGECORD_PROFILE_BADGES_MULTILINE_LAYOUT_V122053') -or !$profileApply.Contains('applyProfileBadgeMultiRowLayout(') -or $profileApply.Contains('placeProfileBadgeFrameBelowNameTag(')) { throw "Source validation failed: the existing native badge-only frame must wrap in place without being moved." }
if (!$source.Contains('BADGECORD_STAFF_PAGE_VISIBLE_TO_STAFF_V12211') -or !$source.Contains('if (!isBadgecordStaff())')) { throw "Source validation failed: the Staff tab must be restricted to server-verified Staff." }
if (!$source.Contains('BADGECORD_MEMBER_DIRECTORY_AND_STAFF_MODERATION_V12211') -or !$source.Contains('BADGECORD_USERS_PRIVACY_MEMBER_SUMMARY_V12211') -or !$source.Contains('Search members')) { throw "Source validation failed: Users directory and privacy-aware search UI are missing." }
if (!$source.Contains('BADGECORD_STAFF_LIST_NORMALIZATION_V12212') -or !$source.Contains('normalizeNetworkUserList')) { throw "Source validation failed: Staff/Users API lists must be normalized before rendering." }
if (!$source.Contains('SafeStaffSettingsPage = ErrorBoundary.wrap(StaffSettingsPage') -or !$source.Contains('SafeUsersSettingsPage = ErrorBoundary.wrap(UsersSettingsPage')) { throw "Source validation failed: Staff and Users pages must be isolated by React error boundaries." }
if (!$source.Contains('BADGECORD_MESSAGE_BADGE_GEOMETRY_ANCHOR_V12212') -or !$source.Contains('BADGECORD_PROFILE_NAME_INLINE_FALLBACK_INSIDE_USERNAME_V12212')) { throw "Source validation failed: message/profile badges must use geometry-aware inline username placement." }
if (!$source.Contains('data-badgecord-name-badges-centered="true"') -or !$source.Contains('data-badgecord-message-badges-centered="true"') -or !$source.Contains('BADGECORD_MESSAGE_BADGE_HOST_BASELINE_FIX_V12212') -or !$source.Contains('BADGECORD_PROFILE_NAME_BADGE_BASELINE_V12212') -or !$source.Contains('BADGECORD_TOOLTIP_TRIGGER_PROPS_PRESERVED_V12215') -or !$source.Contains('BADGECORD_TOOLTIP_POINTER_EVENTS_ENABLED_V12215')) { throw "Source validation failed: name badge centering, baseline sizing or tooltip interaction markers are missing." }
if (!$source.Contains('BADGECORD_STAFF_BADGE_OPTICALLY_CENTERED_V12216') -or !$source.Contains('transform: "none"') -or !$source.Contains('verticalAlign: "middle"') -or $source.Contains('translate(3px, -3px)')) { throw "Source validation failed: Badgecord Staff badge must use centered, unshifted, fixed-pixel sizing." }
if (!$source.Contains('BADGECORD_PROFILE_TOOLTIP_USES_VENCORD_TOOLTIP_V12218') -or !$source.Contains('BADGECORD_FEATURED_BADGE_INFO_LINE_V122023') -or !$source.Contains('<Tooltip') -or !$source.Contains('tooltipContentClassName="badgecord-profile-tooltip-content"') -or !$source.Contains('infoLabel={infoLabel}')) { throw "Source validation failed: profile Name/Staff badges must use Vencord's visible tooltip portal." }
if (!$source.Contains('BADGECORD_UNIFIED_HOVER_CARD_ALL_SURFACES_V12219') -or !$source.Contains('BADGECORD_NAME_BADGES_USE_SHARED_HOVERCARD_V12219') -or !$source.Contains('BADGECORD_SERVER_BADGES_USE_SHARED_HOVERCARD_V12219') -or !$source.Contains('return <BadgecordHoverableBadge badge={badge} height={height} maxWidth={maxWidth} />;')) { throw "Source validation failed: Name and Server badges must use the shared visible hovercard renderer on every surface." }
if (!$source.Contains('BADGECORD_MEMBER_BADGES_CENTERED_SHARED_RENDERER_V12219') -or !$source.Contains('BADGECORD_MESSAGE_BADGE_HOST_FONT_BASELINE_V12219') -or !$source.Contains('BADGECORD_TOOLTIP_PORTAL_ZINDEX_V12219')) { throw "Source validation failed: chat/member badge baseline and tooltip portal layering fixes are missing." }
if (!$source.Contains('BADGECORD_STAFF_BADGE_EM_SCALE_V12218') -or !$source.Contains('const slotSize = isStaffBadge ? "1em" : `${height}px`;') -or !$source.Contains('const imageSize = isStaffBadge ? "0.86em" : `${height}px`;') -or !$source.Contains('lineHeight: 1') -or !$source.Contains('BADGECORD_STAFF_CHAT_CENTERING_SHARED_RENDERER_V12219')) { throw "Source validation failed: shared Staff badge renderer must use a centered font-relative slot on every surface." }
if (!$source.Contains('Badgecord account moderation') -or !$source.Contains('/moderation') -or !$source.Contains('Lift suspension') -or !$source.Contains('Clear timeout')) { throw "Source validation failed: Badgecord-only moderation controls are missing." }
if (!$source.Contains('timeoutMinutes') -or !$source.Contains('Suspend') -or !$source.Contains('Feature access')) { throw "Source validation failed: Staff feature restriction and timeout/suspension UI is incomplete." }
if (!$source.Contains('BADGECORD_PUBLIC_ROLE_LABEL_MODERATOR_V1230') -or !$source.Contains('if (role === "owner" || role === "staff") return "Staff";') -or !$source.Contains('if (role === "moderator") return "Moderator";')) { throw "Source validation failed: Owner, Staff and Moderator roles must be labelled correctly." }
if (!$source.Contains('BADGECORD_MODERATOR_INHERITS_STANDARD_BADGE_ACCESS_V122055') -or !$source.Contains('BADGECORD_MODERATOR_STANDARD_ACCESS_RESTORATION_V122055') -or !$source.Contains('Included by Moderator role') -or !$source.Contains('Restore standard badge access') -or !$source.Contains('if (enabled) permissionFailures = await restoreModeratorStandardBadgeAccess(userId);') -or !$source.Contains('async function repairModeratorStandardBadgeAccess(userId: string)')) { throw "Source validation failed: Moderators must retain normal Badges, Name Badges and Server Badges access, with automatic restoration and a Staff repair action." }

if (!$source.Contains('BADGECORD_PER_DISCORD_ACCOUNT_SESSIONS_V122021') -or !$source.Contains('getNetworkSessionStorageKey') -or !$source.Contains('UserStore.getCurrentUser')) { throw "Source validation failed: separate persistent Network sessions per Discord account are missing." }
if (!$source.Contains('BADGECORD_PER_ACCOUNT_SESSION_AUTO_SWITCH_V122021') -or !$source.Contains('startNetworkAccountSessionWatcher')) { throw "Source validation failed: automatic session switching when changing Discord accounts is missing." }
if (!$source.Contains('BADGECORD_NATIVE_PROFILE_LAYOUT_PRESERVED_V122051') -or !$source.Contains('BADGECORD_PROFILE_ROOTS_INNERMOST_V122052') -or !$source.Contains('BADGECORD_REMOTE_PROFILE_ID_AUTHORITATIVE_V122051') -or !$source.Contains('BADGECORD_REMOTE_NATIVE_BADGES_FILTERED_V122052') -or !$source.Contains('BADGECORD_PROFILE_ROW_WIDTH_USES_IDENTITY_COLUMN_V122052') -or !$source.Contains('BADGECORD_NATIVE_PROFILE_BADGE_FRAME_LEFT_TO_DISCORD_V122052') -or !$source.Contains('BADGECORD_PROFILE_BADGE_LAYOUT_SCOPE_CONTAINS_NATIVE_FRAME_V122053') -or !$source.Contains('BADGECORD_PROFILE_BADGES_MULTILINE_LAYOUT_V122053')) { throw "Source validation failed: isolated profile identity and in-place multi-row native badge layout are required." }
if (!$source.Contains('BADGECORD_PROFILE_NAME_SERVER_BADGES_WRAP_V122021') -or !$source.Contains('flexWrap: "wrap"')) { throw "Source validation failed: Name and Server Badges must wrap to following rows." }
if (!$source.Contains('["flex-wrap", "wrap"]') -or !$source.Contains('["width", "100%"]') -or !$source.Contains('configureMyBadgesTrigger(nativeFrame)')) { throw "Source validation failed: the native profile badge frame must fill its profile column, wrap into rows and hide any residual +N counter." }


if (!$source.Contains("BADGECORD_VARIANT_DROPDOWN_ONE_AT_A_TIME_PORTAL_V122085") -or !$source.Contains("ReactDOM.createPortal") -or !$source.Contains('overscrollBehavior: "contain"')) { throw "Source validation failed: badge dropdown must be exclusive, body-portalled and viewport constrained." }
if (!$source.Contains("data-badgecord-native-size") -or !$source.Contains("BADGECORD_SUSPENDED_BADGE_PROFILE_SIZE_20PX_V122085")) { throw "Source validation failed: native-size custom badge icons and 20px suspended badge are missing." }
if (!$source.Contains('title: "Preferences"') -or !$source.Contains("BADGECORD_PREFERENCES_NONE_OPTION_V122085")) { throw "Source validation failed: Preferences rename or None option is missing." }

foreach ($marker in @(
    'NAME_BADGE_DECORATOR_ID','BadgecordNetworkRole','BadgecordNetworkFeature','ACCOUNT_PAGE_KEY','STAFF_PAGE_KEY','USERS_PAGE_KEY',
    'AccountSettingsPage','StaffSettingsPage','UsersSettingsPage','Badgecord Staff','badgecord_staff','BADGECORD_NETWORK_SESSION_KEY',
    'BADGECORD_PERSISTENT_NETWORK_SESSION_V12209','BADGECORD_DATASTORE_SESSION_V12210','BADGECORD_MESSAGE_NAME_BADGES_BEFORE_GUILD_TAG_V12210',
    'BADGECORD_MESSAGE_BADGE_HOSTS_V12210','BADGECORD_SINGLE_SETTINGS_CATEGORY_V12209','BADGECORD_REGISTER_SINGLE_SETTINGS_CATEGORY_V12209',
    'BADGECORD_NAME_BADGES_BEFORE_SERVER_BADGES_V12209','BADGECORD_FEATURED_AFTER_NORMAL_V12209','BADGECORD_PROFILE_NAME_BADGES_PRECEDE_SERVER_TAG_V12209',
    'BADGECORD_NETWORK_SESSION_EVENT','startBadgecordNetworkConnect','BADGECORD_STAFF_BADGE_ICON','ACCOUNT_SETTINGS_ICON',
    'canEquipBadgecordStaffBadge','BADGECORD_SETTINGS_ICONS','BADGECORD_NETWORK_FEATURES_GATE_RENDERING',
    'BADGECORD_NETWORK_FEATURES_GATE_PROFILE_DECORATIONS','BADGECORD_SELECT_ALL_EXCLUDES_NETWORK_STAFF_BADGE',
    'ServerBadgeSettingsIcon','StatusSettingsIcon','MyBadgesSettingsIcon','StatusSettingsPage','MyBadgesSettingsPage',
    'UnderConstructionArtwork','SafeServerBadgeSettingsPage','UNDER_CONSTRUCTION_GIF','STATUS_PAGE_KEY','MY_BADGES_PAGE_KEY',
    'EXTRA_BADGE_ASSETS','SPECIAL_FLAIR_ASSETS','SERVER_BADGE_ASSETS','enabledServerBadgeIds','addMessageDecoration',
    'addMemberListDecorator','data-badgecord-profile-icon',
    'BADGECORD_NATIVE_PROFILE_CLICK_NOT_OVERRIDDEN','BADGECORD_STAFF_BADGE_REQUIRES_FEATURED_AND_BADGES_ACCESS_V122066','BADGECORD_STAFF_PROFILE_BADGE_LEGACY_ACCESS_BRIDGE_V122066','BADGECORD_NATIVE_EDITOR_TEXT_NODE_DETECTION_V122070','BADGECORD_NATIVE_BADGE_EDITOR_CUSTOM_PANEL_V122072','BADGECORD_REMOTE_PROFILE_NOT_GATED_BY_VIEWER_TOGGLE_V122072','BADGECORD_REMOTE_BADGE_IMAGES_TRY_ALL_CACHED_SOURCES_V122072','BADGECORD_NATIVE_PROFILE_MULTILINE_FALLBACK_PRESERVES_SEPARATE_ROWS_V122072','BADGECORD_STAFF_IS_FEATURED_PROFILE_BADGE_NOT_NAME_BADGE_V122066','BADGECORD_CUSTOM_BADGES_PUBLICLY_VISIBLE_ACROSS_ACCOUNTS_V122066',
    'BADGECORD_FEATURED_PERMISSION_GATE','BADGECORD_PROFILE_NAME_BADGES_INLINE_ONLY_V12211',
    'BADGECORD_NATIVE_DISCORD_BADGES_PRESERVED_FOR_UNREGISTERED_USERS_V122052','BADGECORD_PROFILE_BADGE_CAP_REMOVED_V122053','BADGECORD_PROFILE_BADGES_MULTILINE_LAYOUT_V122053','BADGECORD_PROFILE_BADGE_LAYOUT_SCOPE_CONTAINS_NATIVE_FRAME_V122053','BADGECORD_USERS_PRIVACY_MEMBER_SUMMARY_V12211','BADGECORD_STAFF_LIST_NORMALIZATION_V12212','BADGECORD_USERS_LIST_NORMALIZATION_V12212','BADGECORD_MESSAGE_BADGE_GEOMETRY_ANCHOR_V12212','BADGECORD_PROFILE_NAME_INLINE_FALLBACK_INSIDE_USERNAME_V12212','BADGECORD_MESSAGE_BADGE_HOST_BASELINE_FIX_V12212','BADGECORD_PROFILE_NAME_BADGE_BASELINE_V12212','BADGECORD_TOOLTIP_TRIGGER_PROPS_PRESERVED_V12215','BADGECORD_TOOLTIP_POINTER_EVENTS_ENABLED_V12215','BADGECORD_STAFF_BADGE_OPTICALLY_CENTERED_V12216','BADGECORD_PROFILE_TOOLTIP_USES_VENCORD_TOOLTIP_V12218','BADGECORD_STAFF_BADGE_EM_SCALE_V12218','BADGECORD_TOOLTIP_STYLE_REFRESH_V12218','BADGECORD_UNIFIED_HOVER_CARD_ALL_SURFACES_V12219','BADGECORD_STAFF_CHAT_CENTERING_SHARED_RENDERER_V12219','BADGECORD_NAME_BADGES_USE_SHARED_HOVERCARD_V12219','BADGECORD_SERVER_BADGES_USE_SHARED_HOVERCARD_V12219','BADGECORD_MEMBER_BADGES_CENTERED_SHARED_RENDERER_V12219','BADGECORD_MESSAGE_BADGE_HOST_FONT_BASELINE_V12219','BADGECORD_TOOLTIP_PORTAL_ZINDEX_V12219','BADGECORD_NETWORK_INPUT_STYLE_DEFINED_V122020','BADGECORD_STAFF_BADGE_GLOBAL_VISIBILITY_V122020','BADGECORD_STAFF_BADGE_GLOBAL_REFRESH_V122020','BADGECORD_SETTINGS_CATEGORY_USER_ICON_V122020','BADGECORD_PER_DISCORD_ACCOUNT_SESSIONS_V122021','BADGECORD_ACCOUNT_SWITCH_SESSION_SYNC_V122021','BADGECORD_PER_ACCOUNT_SESSION_AUTO_SWITCH_V122021','BADGECORD_OAUTH_SESSION_BOUND_TO_DISCORD_USER_V122021','BADGECORD_PROFILE_NAME_SERVER_BADGES_WRAP_V122021','BADGECORD_HIDE_NATIVE_OVERFLOW_COUNT_KEEP_DISCORD_FRAME_V122021','BADGECORD_NATIVE_BADGES_MULTIROW_FRAME_INTEGRATION_V122021','BADGECORD_OAUTH_AUTHORIZED_USER_MUST_MATCH_ACTIVE_ACCOUNT_V122021','BADGECORD_LEGACY_SESSION_KEYS_CLEANED_V122021','BADGECORD_NAME_DECORATIONS_ORGANIZED_INLINE_V122024','BADGECORD_SETTINGS_NAV_FIXED_INNER_BADGE_SCROLL_V122024','BADGECORD_YOUTUBE_CREATOR_PROFILE_BADGE_V122024','BADGECORD_SERVER_BADGES_CROWN_NEW_HERE_V122028','BADGECORD_MY_BADGES_SHOW_EQUIPPED_ARTWORK_V122028','BADGECORD_PUBLIC_BADGE_DIRECTORY_SYNC_V122029','BADGECORD_PUBLIC_BADGES_PROFILE_CHAT_MEMBER_V122029','BADGECORD_HOVERCARD_BODY_PORTAL_ALL_SURFACES_V122029'
)) {
    if (!$source.Contains($marker)) { throw "Source validation failed: required marker '$marker' is missing. Nothing was changed." }
}

if ($source.Contains([char]8)) { throw "Source validation failed: a backspace control character was found in editor detection." }
if ($source -match '\bNAME_BADGE_COPY\b|\bSERVER_BADGE_COPY\b') { throw "Source validation failed: obsolete undefined badge-copy maps are still referenced." }
if ($source -notmatch 'const\s+badgeTextPattern\s*=\s*/\\b\(\?:badges\?.*\\b/i;') { throw "Source validation failed: badge-editor word-boundary detection is missing." }
if ($source.Contains('component: BadgecordNativeProfileBadge')) { throw "Source validation failed: custom badge renderer must not replace Discord's native badge renderer." }

# Include both the standard iconHash values and PROFILE_ASSET_HASHES. These are
# compact 32x32/64x64 profile icons. Directory artwork is consumed directly at runtime.
$hashScanSource = $source
$hashes = @([regex]::Matches($hashScanSource, '(?i)(?<![a-f0-9])[a-f0-9]{32}(?![a-f0-9])') | ForEach-Object { $_.Value.ToLowerInvariant() } | Sort-Object -Unique)
if ($hashes.Count -lt 30) { throw "Asset scan found only $($hashes.Count) profile badge hashes. Expected at least 30." }

$specialFlairs = [ordered]@{
    official       = "https://discordresources.com/img/special/Official.svg"
    system         = "https://discordresources.com/img/special/System.svg"
    server         = "https://discordresources.com/img/special/Server.svg"
    verifiedBot    = "https://discordresources.com/img/special/VerifiedBot.svg"
    verifiedApp    = "https://discordresources.com/img/special/VerifiedApp.svg"
    bot            = "https://discordresources.com/img/special/Bot.svg"
    app            = "https://discordresources.com/img/special/App.svg"
    beta           = "https://discordresources.com/img/special/Beta.svg"
    lightAi        = "https://discordresources.com/img/special/LightAi.svg"
    darkAi         = "https://discordresources.com/img/special/DarkAi.svg"
    originalPoster = "https://discordresources.com/img/special/OriginalPoster.svg"
}

$serverBadges = [ordered]@{
    staff               = "https://discordresources.com/img/server/Staff.svg"
    partnered           = "https://discordresources.com/img/server/Partnered.svg"
    verified            = "https://discordresources.com/img/server/Verified.svg"
    discoverableBoosted = "https://discordresources.com/img/server/DiscoverableBoosted.svg"
    discoverable        = "https://discordresources.com/img/server/Discoverable.svg"
    communityBoosted    = "https://discordresources.com/img/server/CommunityBoosted.svg"
    community           = "https://discordresources.com/img/server/Community.svg"
    serverOwnerCrown    = @("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/server/crown.svg", "https://github.com/mezotv/discord-badges/raw/refs/heads/main/assets/server/crown.svg")
    newHere             = @("https://raw.githubusercontent.com/mezotv/discord-badges/main/assets/server/new-here.svg", "https://github.com/mezotv/discord-badges/raw/refs/heads/main/assets/server/new-here.svg")
}

$extraBadges = @(

    [pscustomobject]@{ Key='account_age_seed'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/dda73966211a0c16533f8fcd9f1f27c27a628ef562927270e79df9b9c5e6cb12.svg','https://media.discordapp.net/assets/content/dda73966211a0c16533f8fcd9f1f27c27a628ef562927270e79df9b9c5e6cb12.svg') }
    [pscustomobject]@{ Key='account_age_sprout'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/74e1884f930b0d69986f92aeea77d3ff3d3d00c540f386b63e6ebb382d5e927d.svg','https://media.discordapp.net/assets/content/74e1884f930b0d69986f92aeea77d3ff3d3d00c540f386b63e6ebb382d5e927d.svg') }
    [pscustomobject]@{ Key='account_age_bud'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/217dab12dcb72d4c95f2863e9dddd5c42003345a001684ea55a736172f32eea1.svg','https://media.discordapp.net/assets/content/217dab12dcb72d4c95f2863e9dddd5c42003345a001684ea55a736172f32eea1.svg') }
    [pscustomobject]@{ Key='account_age_sapling'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/26b89419a4f562ab31a1a72eac04833aa1026af937f1d53c088ec258df3db84b.svg','https://media.discordapp.net/assets/content/26b89419a4f562ab31a1a72eac04833aa1026af937f1d53c088ec258df3db84b.svg') }
    [pscustomobject]@{ Key='account_age_blossom'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/1db184b6d10a61a37dc30efdc74d587560fac5291c8bb329977e93bb5a312602.svg','https://media.discordapp.net/assets/content/1db184b6d10a61a37dc30efdc74d587560fac5291c8bb329977e93bb5a312602.svg') }
    [pscustomobject]@{ Key='account_age_redwood'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/6b0f2ed5be272942eeabea3a0289027d164c7b1ce6a76166d1c928a57db762c5.svg','https://media.discordapp.net/assets/content/6b0f2ed5be272942eeabea3a0289027d164c7b1ce6a76166d1c928a57db762c5.svg') }
    [pscustomobject]@{ Key='account_age_sequoia'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/c095e3e73591843a22dc979d1fcfe3d6cf6841d1f51387d208d19f8bed01deb7.svg','https://media.discordapp.net/assets/content/c095e3e73591843a22dc979d1fcfe3d6cf6841d1f51387d208d19f8bed01deb7.svg') }
    [pscustomobject]@{ Key='account_age_bristlecone'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/867feeff5acd481c80bae557c586718fb5390bbaaa1cbde55fae296a7884e799.svg','https://media.discordapp.net/assets/content/867feeff5acd481c80bae557c586718fb5390bbaaa1cbde55fae296a7884e799.svg') }
    [pscustomobject]@{ Key='account_age_stromatolite'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/a6f4c487be2aa012f41f1fba40e664f914ede9251f4b967d890ab5c065a29fb7.svg','https://media.discordapp.net/assets/content/a6f4c487be2aa012f41f1fba40e664f914ede9251f4b967d890ab5c065a29fb7.svg') }
    [pscustomobject]@{ Key='account_age_primordial'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/1d8caace0299b12bcc469c35ce927e838abd9c645a22fe7c556f4394e57fa79b.svg','https://media.discordapp.net/assets/content/1d8caace0299b12bcc469c35ce927e838abd9c645a22fe7c556f4394e57fa79b.svg') }

    [pscustomobject]@{ Key='game_variety_sampler'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/ed18d5976c01a4ea19f5a13af08f0547582405cbe48b098b0822e352b8e0a822.svg','https://media.discordapp.net/assets/content/ed18d5976c01a4ea19f5a13af08f0547582405cbe48b098b0822e352b8e0a822.svg') }
    [pscustomobject]@{ Key='game_variety_dabbler'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/e450d5279537db06ee47a104af520b884adaa7ffc3ef2627157526bf1c58e840.svg','https://media.discordapp.net/assets/content/e450d5279537db06ee47a104af520b884adaa7ffc3ef2627157526bf1c58e840.svg') }
    [pscustomobject]@{ Key='game_variety_enthusiast'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/158a9d91b8ca9e96d4afeee38cd640fc51483a8196edb9af0c26e44727acafae.svg','https://media.discordapp.net/assets/content/158a9d91b8ca9e96d4afeee38cd640fc51483a8196edb9af0c26e44727acafae.svg') }
    [pscustomobject]@{ Key='game_variety_ranger'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/9e491942070007f64011ae4fc478926b96433698c07621fc43bafdd5efe83912.svg','https://media.discordapp.net/assets/content/9e491942070007f64011ae4fc478926b96433698c07621fc43bafdd5efe83912.svg') }
    [pscustomobject]@{ Key='game_variety_explorer'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/e25fc55814262150e154ddb1a2b55fc5ed8ed5ba2ff1a22a33d4a41e651e370a.svg','https://media.discordapp.net/assets/content/e25fc55814262150e154ddb1a2b55fc5ed8ed5ba2ff1a22a33d4a41e651e370a.svg') }
    [pscustomobject]@{ Key='game_variety_adventurer'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/542d5277e0001ea738d5eb57b247dcab9ce6e0c29493d5892203f6258fde55b9.svg','https://media.discordapp.net/assets/content/542d5277e0001ea738d5eb57b247dcab9ce6e0c29493d5892203f6258fde55b9.svg') }
    [pscustomobject]@{ Key='game_variety_voyager'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/082e693cb9ce98b81af618978d449409efc6522b061bc0eac6e88a949fd888c6.svg','https://media.discordapp.net/assets/content/082e693cb9ce98b81af618978d449409efc6522b061bc0eac6e88a949fd888c6.svg') }
    [pscustomobject]@{ Key='game_variety_maverick'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/6fc242e9e8259c471a5e4599cd09af5476e622a572ff235883173913bf506103.svg','https://media.discordapp.net/assets/content/6fc242e9e8259c471a5e4599cd09af5476e622a572ff235883173913bf506103.svg') }
    [pscustomobject]@{ Key='game_variety_polymath'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/be9a4d119b8e0d7fc1df7e5a12081332637cb9c978a90377cb9c930500b2fbe6.svg','https://media.discordapp.net/assets/content/be9a4d119b8e0d7fc1df7e5a12081332637cb9c978a90377cb9c930500b2fbe6.svg') }
    [pscustomobject]@{ Key='game_variety_universalist'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/fcc34d343451505c642f3397cec2669a2de3a4a410fb968f794b3a1a0dcd1728.svg','https://media.discordapp.net/assets/content/fcc34d343451505c642f3397cec2669a2de3a4a410fb968f794b3a1a0dcd1728.svg') }

    [pscustomobject]@{ Key='streaming_newcomer'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/c56b451e3bf04181182c2529e9bd3659e569ea80f582858090007f0752401b38.svg','https://media.discordapp.net/assets/content/c56b451e3bf04181182c2529e9bd3659e569ea80f582858090007f0752401b38.svg') }
    [pscustomobject]@{ Key='streaming_fledgling'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/2e25ba794f6f371ea0f52eb2d3c8fb2b04094a56f388515e13a9bd6d7949a018.svg','https://media.discordapp.net/assets/content/2e25ba794f6f371ea0f52eb2d3c8fb2b04094a56f388515e13a9bd6d7949a018.svg') }
    [pscustomobject]@{ Key='streaming_breakout'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/4e847b4dca20fbf1c56d3a47cac3c9204f02113c9d5a270ebebdf12909c75848.svg','https://media.discordapp.net/assets/content/4e847b4dca20fbf1c56d3a47cac3c9204f02113c9d5a270ebebdf12909c75848.svg') }
    [pscustomobject]@{ Key='streaming_standout'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/27d0e6939f13dcf113243fc9eac642b15e9764ad891e06c5ed78d45a17678582.svg','https://media.discordapp.net/assets/content/27d0e6939f13dcf113243fc9eac642b15e9764ad891e06c5ed78d45a17678582.svg') }
    [pscustomobject]@{ Key='streaming_trendsetter'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/af681483be2035f14b0f2bfe2e25a8944c97149172938888ca1008edbe037aad.svg','https://media.discordapp.net/assets/content/af681483be2035f14b0f2bfe2e25a8944c97149172938888ca1008edbe037aad.svg') }
    [pscustomobject]@{ Key='streaming_headliner'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/e69a0c86a476c9782ea1d3e7b5ba308eec3d9d6a3eae6ab8af3180f67d16b468.svg','https://media.discordapp.net/assets/content/e69a0c86a476c9782ea1d3e7b5ba308eec3d9d6a3eae6ab8af3180f67d16b468.svg') }
    [pscustomobject]@{ Key='streaming_star'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/06b6206db966635cf626651bdb94eacce5a23ab05dc7f600f7d31aa482b2058c.svg','https://media.discordapp.net/assets/content/06b6206db966635cf626651bdb94eacce5a23ab05dc7f600f7d31aa482b2058c.svg') }
    [pscustomobject]@{ Key='streaming_sensation'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/1a3b9120ecd64c342083c37980b225d29ebf4544da6ab546c9268f87904c9dfe.svg','https://media.discordapp.net/assets/content/1a3b9120ecd64c342083c37980b225d29ebf4544da6ab546c9268f87904c9dfe.svg') }
    [pscustomobject]@{ Key='streaming_visionary'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/85f714b90ed3ceb1e00e1f2069bf3ebd564962fa940c92540061537a045e54ab.svg','https://media.discordapp.net/assets/content/85f714b90ed3ceb1e00e1f2069bf3ebd564962fa940c92540061537a045e54ab.svg') }
    [pscustomobject]@{ Key='streaming_phenomenon'; Kind='svg'; Urls=@('https://cdn.discordapp.com/assets/content/61331d04b7a9542b38bfa59583360c0b9b93c6496a04f99c0ab37fa1d83ec58a.svg','https://media.discordapp.net/assets/content/61331d04b7a9542b38bfa59583360c0b9b93c6496a04f99c0ab37fa1d83ec58a.svg') }

    [pscustomobject]@{ Key='a_clown_limited_time'; Kind='svg'; Urls=@('https://discord.com/assets/971cfe4aa5c0582000ea.svg','https://cdn.discordapp.com/assets/971cfe4aa5c0582000ea.svg') }
)

# Cache survives installer retries. Non-Discord artwork assets are reused where applicable.
$downloadRoot = Join-Path $env:LOCALAPPDATA "Badgecord\AssetCache\v12.20.91"
New-Item -ItemType Directory -Path $downloadRoot -Force | Out-Null

function Get-AssetMime([string]$Path, [string]$Kind) {
    if (!(Test-Path -LiteralPath $Path)) { return $null }
    try {
        $bytes = [System.IO.File]::ReadAllBytes($Path)
        if ($bytes.Length -lt 32) { return $null }
        if ($Kind -eq 'svg') {
            $text = [System.Text.Encoding]::UTF8.GetString($bytes)
            if ($text -match '(?is)<svg(?:\s|>)' -and $text -notmatch '(?is)<html|<!doctype') { return 'image/svg+xml' }
            return $null
        }
        # Do not assume a .png URL must negotiate PNG: Discord's CDN may return WebP.
        # Detect the actual file format and embed the correct MIME type.
        if ($bytes.Length -ge 24 -and $bytes[0] -eq 137 -and $bytes[1] -eq 80 -and $bytes[2] -eq 78 -and $bytes[3] -eq 71 -and $bytes[4] -eq 13 -and $bytes[5] -eq 10 -and $bytes[6] -eq 26 -and $bytes[7] -eq 10) {
            $w = ([uint32]$bytes[16] * 16777216) + ([uint32]$bytes[17] * 65536) + ([uint32]$bytes[18] * 256) + [uint32]$bytes[19]
            $h = ([uint32]$bytes[20] * 16777216) + ([uint32]$bytes[21] * 65536) + ([uint32]$bytes[22] * 256) + [uint32]$bytes[23]
            if ($w -gt 0 -and $h -gt 0) { return 'image/png' }
        }
        if ($bytes.Length -ge 16 -and [System.Text.Encoding]::ASCII.GetString($bytes, 0, 4) -eq 'RIFF' -and [System.Text.Encoding]::ASCII.GetString($bytes, 8, 4) -eq 'WEBP') { return 'image/webp' }
        if ($bytes.Length -ge 4 -and $bytes[0] -eq 255 -and $bytes[1] -eq 216 -and $bytes[2] -eq 255) { return 'image/jpeg' }
        if ($bytes.Length -ge 10) {
            $gif = [System.Text.Encoding]::ASCII.GetString($bytes, 0, 6)
            if ($gif -eq 'GIF87a' -or $gif -eq 'GIF89a') { return 'image/gif' }
        }
    } catch { return $null }
    return $null
}

function Add-AssetLine([System.Collections.Generic.List[string]]$List, [string]$Key, [string]$Mime, [string]$Path) {
    $base64 = [Convert]::ToBase64String([System.IO.File]::ReadAllBytes($Path))
    $List.Add(('    "{0}": "data:{1};base64,{2}"' -f $Key, $Mime, $base64))
}

# Last Meadow Online has no profile-badge CDN hash. Embed the badge artwork locally
# so Discord's restrictive image CSP cannot block a third-party image host.
$lastMeadowImagePath = Join-Path $downloadRoot "extra-last_meadow_online.png"
$lastMeadowImageMime = Get-AssetMime -Path $lastMeadowImagePath -Kind 'png'
if (!$lastMeadowImageMime) {
    if (Test-Path -LiteralPath $lastMeadowImagePath) { Remove-Item -LiteralPath $lastMeadowImagePath -Force }
    $lastMeadowImageUrl = "https://raw.githubusercontent.com/dev-hoehle/discord-badges/main/png/last_meadow.png"
    try {
        Invoke-WebRequest -Uri $lastMeadowImageUrl -OutFile $lastMeadowImagePath -UseBasicParsing -TimeoutSec 30
    } catch {
        throw "Could not download the Last Meadow Online badge image. Nothing was installed. Details: $($_.Exception.Message)"
    }
    $lastMeadowImageMime = Get-AssetMime -Path $lastMeadowImagePath -Kind 'png'
    if (!$lastMeadowImageMime) { Remove-Item -LiteralPath $lastMeadowImagePath -Force -ErrorAction SilentlyContinue; throw "Last Meadow Online artwork did not validate as a PNG. Nothing was installed." }
}

# Build one download queue for every artwork type. Eight concurrent requests are
# enough to reduce install time without overwhelming Discord's CDN.
$specs = New-Object System.Collections.Generic.List[object]
foreach ($hash in $hashes) {
    $file = Join-Path $downloadRoot ("badge-" + $hash + ".bin")
    $urls = @(
        "https://cdn.discordapp.com/badge-icons/$hash.png?size=512",
        "https://cdn.discordapp.com/badge-icons/$hash.png?size=256",
        "https://cdn.discordapp.com/badge-icons/$hash.png"
    )
    $specs.Add([pscustomobject]@{ Group='badge'; Key=$hash; Kind='png'; Urls=$urls; Path=$file; Mime=$null })
}

# The tiered Game Time catalogue also uses compact slug-based icons. Cache these
# separately from the old hash assets so they can be embedded even if metadata
# delivery is delayed or localized. No large Game Time tier artwork is downloaded.
$gameTimeIconSlugs = [ordered]@{
    game_time_casual='game_time_1'
    game_time_recreational='game_time_2'
    game_time_dedicated='game_time_3'
    game_time_committed='game_time_4'
    game_time_serious='game_time_5'
    game_time_devoted='game_time_6'
    game_time_seasoned='game_time_7'
    game_time_ironclad='game_time_8'
    game_time_unshakeable='game_time_9'
    game_time_eternal='game_time_10'
}
foreach ($entry in $gameTimeIconSlugs.GetEnumerator()) {
    $file = Join-Path $downloadRoot ("badge-slug-" + $entry.Key + ".bin")
    $urls = @(
        "https://cdn.discordapp.com/badge-icons/$($entry.Value).png?size=256",
        "https://media.discordapp.net/badge-icons/$($entry.Value).png?size=256",
        "https://cdn.discordapp.com/badge-icons/$($entry.Key).png?size=256",
        "https://media.discordapp.net/badge-icons/$($entry.Key).png?size=256"
    )
    $specs.Add([pscustomobject]@{ Group='badge'; Key=$entry.Key; Kind='png'; Urls=$urls; Path=$file; Mime=$null })
}
foreach ($asset in $extraBadges) {
    $file = Join-Path $downloadRoot ("extra-" + $asset.Key + ".bin")
    $specs.Add([pscustomobject]@{ Group='extra'; Key=$asset.Key; Kind=$asset.Kind; Urls=@($asset.Urls); Path=$file; Mime=$null })
}
foreach ($entry in $specialFlairs.GetEnumerator()) {
    $file = Join-Path $downloadRoot ("flair-" + $entry.Key + ".bin")
    $specs.Add([pscustomobject]@{ Group='special'; Key=$entry.Key; Kind='svg'; Urls=@($entry.Value); Path=$file; Mime=$null })
}
foreach ($entry in $serverBadges.GetEnumerator()) {
    $file = Join-Path $downloadRoot ("server-" + $entry.Key + ".bin")
    $specs.Add([pscustomobject]@{ Group='server'; Key=$entry.Key; Kind='svg'; Urls=@($entry.Value); Path=$file; Mime=$null })
}

$pending = New-Object System.Collections.Generic.List[object]
$officialCdnRefs = 0
foreach ($spec in $specs) {
    $cachedMime = Get-AssetMime -Path $spec.Path -Kind $spec.Kind
    if ($cachedMime) {
        $spec.Mime = $cachedMime
    } else {
        if (Test-Path -LiteralPath $spec.Path) { Remove-Item -LiteralPath $spec.Path -Force }
        $pending.Add($spec)
    }
}

Write-Host "`nOfficial Discord CDN references: $officialCdnRefs. Local Badgecord/custom artwork cache: $($specs.Count - $officialCdnRefs - $pending.Count) reused, $($pending.Count) needing download." -ForegroundColor Cyan
if ($pending.Count -gt 0) {
    $worker = {
        param($Urls, $OutFile, $Kind)
        $lastError = 'No source URL returned a valid image.'
        foreach ($url in $Urls) {
            $response = $null
            $stream = $null
            $memory = $null
            try {
                $request = [System.Net.HttpWebRequest]::Create($url)
                $request.Method = 'GET'
                $request.UserAgent = 'Mozilla/5.0 BadgecordAssetCache/12.0'
                $request.Accept = if ($Kind -eq 'svg') { 'image/svg+xml,*/*;q=0.5' } else { 'image/png,image/webp,image/jpeg,image/gif,*/*;q=0.5' }
                $request.Timeout = 15000
                $request.ReadWriteTimeout = 15000
                $request.AllowAutoRedirect = $true
                $response = $request.GetResponse()
                $stream = $response.GetResponseStream()
                $memory = New-Object System.IO.MemoryStream
                $stream.CopyTo($memory)
                $bytes = $memory.ToArray()
                $mime = $null
                if ($bytes.Length -ge 32) {
                    if ($Kind -eq 'svg') {
                        $text = [System.Text.Encoding]::UTF8.GetString($bytes)
                        if ($text -match '(?is)<svg(?:\s|>)' -and $text -notmatch '(?is)<html|<!doctype') { $mime = 'image/svg+xml' }
                    } else {
                        if ($bytes.Length -ge 24 -and $bytes[0] -eq 137 -and $bytes[1] -eq 80 -and $bytes[2] -eq 78 -and $bytes[3] -eq 71 -and $bytes[4] -eq 13 -and $bytes[5] -eq 10 -and $bytes[6] -eq 26 -and $bytes[7] -eq 10) {
                            $w = ([uint32]$bytes[16] * 16777216) + ([uint32]$bytes[17] * 65536) + ([uint32]$bytes[18] * 256) + [uint32]$bytes[19]
                            $h = ([uint32]$bytes[20] * 16777216) + ([uint32]$bytes[21] * 65536) + ([uint32]$bytes[22] * 256) + [uint32]$bytes[23]
                            if ($w -gt 0 -and $h -gt 0) { $mime = 'image/png' }
                        }
                        if (!$mime -and $bytes.Length -ge 16 -and [System.Text.Encoding]::ASCII.GetString($bytes,0,4) -eq 'RIFF' -and [System.Text.Encoding]::ASCII.GetString($bytes,8,4) -eq 'WEBP') { $mime = 'image/webp' }
                        if (!$mime -and $bytes.Length -ge 4 -and $bytes[0] -eq 255 -and $bytes[1] -eq 216 -and $bytes[2] -eq 255) { $mime = 'image/jpeg' }
                        if (!$mime -and $bytes.Length -ge 10) { $g = [System.Text.Encoding]::ASCII.GetString($bytes,0,6); if ($g -eq 'GIF87a' -or $g -eq 'GIF89a') { $mime = 'image/gif' } }
                    }
                }
                if ($mime) {
                    [System.IO.File]::WriteAllBytes($OutFile, $bytes)
                    return [pscustomobject]@{ Success=$true; Mime=$mime; Error=$null }
                }
                $lastError = "Invalid image signature or empty dimensions from $url"
            } catch { $lastError = $_.Exception.Message }
            finally {
                if ($memory) { $memory.Dispose() }
                if ($stream) { $stream.Dispose() }
                if ($response) { $response.Dispose() }
            }
        }
        return [pscustomobject]@{ Success=$false; Mime=$null; Error=$lastError }
    }

    $pool = [System.Management.Automation.Runspaces.RunspaceFactory]::CreateRunspacePool(1, 8)
    $pool.Open()
    $work = New-Object System.Collections.Generic.List[object]
    try {
        foreach ($spec in $pending) {
            $ps = [PowerShell]::Create()
            $ps.RunspacePool = $pool
            [void]$ps.AddScript($worker).AddArgument([string[]]$spec.Urls).AddArgument([string]$spec.Path).AddArgument([string]$spec.Kind)
            $handle = $ps.BeginInvoke()
            $work.Add([pscustomobject]@{ Spec=$spec; PowerShell=$ps; Handle=$handle })
        }
        $done = 0
        $downloadFailures = New-Object System.Collections.Generic.List[string]
        $optionalBadgeIconFailures = New-Object System.Collections.Generic.List[string]
        foreach ($entry in $work) {
            try {
                $result = $entry.PowerShell.EndInvoke($entry.Handle)
                if ($result.Count -gt 0 -and $result[-1].Success) {
                    $entry.Spec.Mime = $result[-1].Mime
                } else {
                    $errorText = if ($result.Count -gt 0) { $result[-1].Error } else { 'Download worker returned no result.' }
                    if ($entry.Spec.Group -in @('badge', 'extra')) {
                        $optionalBadgeIconFailures.Add("$($entry.Spec.Key): $errorText")
                    } else {
                        $downloadFailures.Add("$($entry.Spec.Group) / $($entry.Spec.Key): $errorText")
                    }
                }
            } catch {
                if ($entry.Spec.Group -in @('badge', 'extra')) {
                    $optionalBadgeIconFailures.Add("$($entry.Spec.Key): $($_.Exception.Message)")
                } else {
                    $downloadFailures.Add("$($entry.Spec.Group) / $($entry.Spec.Key): $($_.Exception.Message)")
                }
            }
            $done++
            Write-Progress -Activity 'Downloading Badgecord badge icons (8 parallel connections)' -Status "$done / $($work.Count)" -PercentComplete ([int](100 * $done / $work.Count))
            try { $entry.PowerShell.Dispose() } catch {}
        }
        Write-Progress -Activity 'Downloading Badgecord badge icons (8 parallel connections)' -Completed
        if ($downloadFailures.Count -gt 0) {
            throw "Could not cache $($downloadFailures.Count) required artwork item(s): $($downloadFailures -join '; '). Verified files remain cached for the next run. No plugin files have been changed."
        }
        # Compact Discord icon downloads are optional. Keep the catalogue key
        # and official CDN URL when Discord's CDN is unavailable; successful PNGs
        # are embedded locally and are preferred before any remote request.
        $failedBadgeSpecs = @($pending | Where-Object { $_.Group -eq 'badge' -and !$_.Mime })
        foreach ($failedSpec in $failedBadgeSpecs) {
            $failedSpec.Mime = 'url-reference'
            $officialCdnRefs++
        }
        if ($optionalBadgeIconFailures.Count -gt 0) {
            Write-Warning "Could not download $($optionalBadgeIconFailures.Count) optional compact badge icon(s). Only those entries will use their official CDN URL before the vector fallback."
        }
    } finally {
        foreach ($entry in $work) { try { $entry.PowerShell.Dispose() } catch {} }
        $pool.Close()
        $pool.Dispose()
    }
}

# Badge Directory artwork is referenced directly from Discord's official CDN at runtime.
# Account Age Seed is the high-resolution fallback when a badge has no dedicated artwork.
$requiredArtworkKeys = @('game_variety_sampler', 'streaming_newcomer')
$accountAgeArtworkKeys = @('account_age_seed','account_age_sprout','account_age_bud','account_age_sapling','account_age_blossom','account_age_redwood','account_age_sequoia','account_age_bristlecone','account_age_stromatolite','account_age_primordial')
foreach ($accountAgeKey in $accountAgeArtworkKeys) {
    if (@($specs | Where-Object { $_.Group -eq 'extra' -and $_.Key -eq $accountAgeKey -and $_.Urls.Count -gt 0 }).Count -eq 0) {
        throw "Required Account Age artwork reference is missing: $accountAgeKey. The plugin was not changed."
    }
}
$missingRequiredArtwork = @()
foreach ($requiredKey in $requiredArtworkKeys) {
    $found = @($specs | Where-Object { $_.Group -eq 'extra' -and $_.Key -eq $requiredKey -and $_.Urls.Count -gt 0 })
    if ($found.Count -eq 0) { $missingRequiredArtwork += $requiredKey }
}
if ($missingRequiredArtwork.Count -gt 0) {
    throw "Required official CDN artwork references are missing: $($missingRequiredArtwork -join ', '). The plugin was not changed."
}

# Assemble the generated TypeScript asset maps from the persistent cache.
$badgeAssetLines = New-Object System.Collections.Generic.List[string]
$extraAssetLines = New-Object System.Collections.Generic.List[string]
$specialAssetLines = New-Object System.Collections.Generic.List[string]
$serverAssetLines = New-Object System.Collections.Generic.List[string]
foreach ($spec in $specs) {
    if ($spec.Group -eq 'badge') { $targetList = $badgeAssetLines }
    elseif ($spec.Group -eq 'extra') { $targetList = $extraAssetLines }
    elseif ($spec.Group -eq 'special') { $targetList = $specialAssetLines }
    elseif ($spec.Group -eq 'server') { $targetList = $serverAssetLines }
    else { throw "Unknown asset group '$($spec.Group)'." }
    if ($spec.Group -eq 'badge' -and $spec.Mime -eq 'url-reference') {
        $officialUrl = [string]$spec.Urls[0]
        $targetList.Add(('    "{0}": "{1}"' -f $spec.Key, $officialUrl))
    } elseif ($spec.Mime) {
        Add-AssetLine -List $targetList -Key $spec.Key -Mime $spec.Mime -Path $spec.Path
    } elseif ($spec.Group -eq 'extra') {
        # Keep the official CDN URL as a fallback if an optional SVG download fails.
        $officialUrl = [string]$spec.Urls[0]
        $targetList.Add(('    "{0}": "{1}"' -f $spec.Key, $officialUrl))
    } else {
        throw "Required local artwork is missing for $($spec.Group) / $($spec.Key)."
    }
}
Add-AssetLine -List $extraAssetLines -Key "last_meadow_online" -Mime $lastMeadowImageMime -Path $lastMeadowImagePath
$gameTimeCached = @($specs | Where-Object { $_.Group -eq 'badge' -and ($_.Key -like 'game_time_*' -or $_.Key -in @('b75fcc4dd1c65dfd4169a203e2102345','f0f32cb2a0003475e443b76a7a2baf45','e0c82f41bcad94a2a52713800fbef768','16f2aeb7465c99efce4d67d9333e3ddc','ba26e83fa68189b41837184e38706f41','851b194288f1913ece6c8d99976519e4','8b10f5c0c30abbd521be5afc2e0dd4ec','d705628490898f2cc22d669cf8b415bc','2bddcbc9f9959dab805eb7196c8112ce','457ce4e657f0ced23197891cc3d75b7d')) })
Write-Host "Prepared $($badgeAssetLines.Count) compact profile icon CDN references ($($gameTimeCached.Count) Game Time icon references), $($extraAssetLines.Count) additional badges, $($specialAssetLines.Count) Special Flairs and $($serverAssetLines.Count) Server Badges and the Under Construction GIF plus the supplied Badgecord settings, badge-access and Status category icons, seven Discord Status icons including the custom None icon, Badgecord Partner and Account Suspendet artwork and the embedded Last Meadow Online PNG." -ForegroundColor Green
if ($gameTimeCached.Count -lt 10) { Write-Warning "Only $($gameTimeCached.Count) of the expected 10 Game Time CDN icon references were found. The UI still has fallback artwork." }

$underConstructionGifBase64 = [Convert]::ToBase64String($underConstructionGifBytes)
$assetModule = @(
        "// Generated by Install-Badgecord-v12.20.91.ps1 after local asset validation."
        "// Discord-owned badge icons are embedded locally after PNG validation where available; official CDN URLs remain per-icon fallbacks."
        "export const BADGE_ICON_ASSETS: Record<string, string> = {"
        ($badgeAssetLines -join ",`n")
        "};"
        "export const EXTRA_BADGE_ASSETS: Record<string, string> = {"
        ($extraAssetLines -join ",`n")
        "};"
        "export const SPECIAL_FLAIR_ASSETS: Record<string, string> = {"
        ($specialAssetLines -join ",`n")
        "};"
        "export const SERVER_BADGE_ASSETS: Record<string, string> = {"
        ($serverAssetLines -join ",`n")
        "};"
        ('export const UNDER_CONSTRUCTION_GIF: string = "data:image/gif;base64,' + $underConstructionGifBase64 + '";')
        ('export const ACCOUNT_SETTINGS_ICON: string = "data:image/png;base64,' + $accountIconBase64 + '";')
        ('export const BADGECORD_STAFF_BADGE_ICON: string = "data:image/png;base64,' + $staffBadgeBase64 + '";')
        ('export const BADGECORD_CATEGORY_ICON: string = "data:image/png;base64,' + $categoryIconBase64 + '";')
        ('export const BADGECORD_BADGES_CATEGORY_ICON: string = "data:image/png;base64,' + $badgesCategoryIconBase64 + '";')
        ('export const BADGECORD_BADGE_ACCESS_CATEGORY_ICON: string = "data:image/png;base64,' + $badgeAccessCategoryIconBase64 + '";')
        ('export const BADGECORD_TOGGLE_OFF_ICON: string = "data:image/png;base64,' + $toggleOffBase64 + '";')
        ('export const BADGECORD_TOGGLE_ON_ICON: string = "data:image/png;base64,' + $toggleOnBase64 + '";')
        ('export const YOUTUBE_CREATOR_BADGE_ICON: string = "data:image/png;base64,' + $youtubeBadgeIconBase64 + '";')
        ('export const YOUTUBE_CREATOR_BADGE_ARTWORK: string = "data:image/png;base64,' + $youtubeBadgeArtworkBase64 + '";')
        ('export const BADGECORD_DEVELOPER_BADGE_ICON: string = "data:image/png;base64,' + $developerBadgeIconBase64 + '";')
        ('export const BADGECORD_MODERATOR_BADGE_ICON: string = "data:image/png;base64,' + $moderatorBadgeIconBase64 + '";')
        ('export const BADGECORD_DISABLED_TOGGLE_ICON: string = "data:image/png;base64,' + $disabledToggleIconBase64 + '";')
        ('export const BADGECORD_PARTNER_BADGE_ICON: string = "data:image/png;base64,' + $partnerBadgeBase64 + '";')
        ('export const BADGECORD_SUSPENDED_BADGE_ICON: string = "data:image/png;base64,' + $suspendedBadgeBase64 + '";')
        ('export const BADGECORD_STATUS_CATEGORY_ICON: string = "data:image/png;base64,' + $statusCategoryIconBase64 + '";')
        ('export const BADGECORD_NEWS_CATEGORY_ICON: string = "data:image/png;base64,' + $newsCategoryIconBase64 + '";')
        ('export const BADGECORD_NEWS_DELETE_ICON: string = "data:image/png;base64,' + $newsDeleteIconBase64 + '";')
        ('export const BADGECORD_NEWS_EDIT_ICON: string = "data:image/png;base64,' + $newsEditIconBase64 + '";')
        ('export const BADGECORD_STATUS_ICONS: Record<string, string> = { none: "data:image/png;base64,' + $statusNoneIconBase64 + '", online: "data:image/png;base64,' + $statusOnlineIconBase64 + '", idle: "data:image/png;base64,' + $statusIdleIconBase64 + '", dnd: "data:image/png;base64,' + $statusDndIconBase64 + '", offline: "data:image/png;base64,' + $statusOfflineIconBase64 + '", streaming: "data:image/png;base64,' + $statusStreamingIconBase64 + '", mobileOnline: "data:image/png;base64,' + $statusMobileOnlineIconBase64 + '" };')
    ) -join "`n"

    $utf8NoBom = [System.Text.UTF8Encoding]::new($false)
    [System.IO.File]::WriteAllText($assetTemplate, $assetModule, $utf8NoBom)
    Write-Host "Validated and cached $($badgeAssetLines.Count) compact profile icon assets (including Game Time compact icons), $($extraBadges.Count) extra badge images, $($specialFlairs.Count) Special Flairs and $($serverBadges.Count) Server Badges and the Under Construction GIF." -ForegroundColor Green

    $stamp = Get-Date -Format "yyyyMMdd-HHmmss"
    $backupRoot = Join-Path (Join-Path $HOME "Downloads") ("Badgecord-v12.20.91-Rollback-" + $stamp)
    $pluginBackup = Join-Path $backupRoot "plugin"
    $distBackup = Join-Path $backupRoot "dist"
    $distDir = Join-Path $vencord "dist"
    $hadTargetDir = Test-Path -LiteralPath $targetDir
    $hadDistDir = Test-Path -LiteralPath $distDir

    New-Item -ItemType Directory -Force -Path $backupRoot | Out-Null
    if ($hadTargetDir) {
        Copy-Item -LiteralPath $targetDir -Destination $pluginBackup -Recurse -Force
    }
    if ($hadDistDir) {
        Copy-Item -LiteralPath $distDir -Destination $distBackup -Recurse -Force
    }

    try {
        New-Item -ItemType Directory -Force -Path $targetDir | Out-Null
        Copy-Item -LiteralPath $sourceFile -Destination $targetFile -Force
        Copy-Item -LiteralPath $assetTemplate -Destination $targetAssets -Force
        Copy-Item -LiteralPath $nativeTemplate -Destination $targetNative -Force
        Write-Host "Badgecord source, generated artwork maps and native CSP permission installed." -ForegroundColor Green

        Push-Location $vencord
        try {
            Write-Host "`nBuilding Vencord with Badgecord v12.20.91..." -ForegroundColor Cyan
            & pnpm build
            $buildExit = $LASTEXITCODE
            if ($buildExit -ne 0) {
                throw "Vencord build failed with exit code $buildExit. The previous plugin and build will be restored."
            }
        } finally {
            Pop-Location
        }

        Write-Host "`nBadgecord v12.20.91 installer-fix build completed." -ForegroundColor Green
        Write-Host "The existing Vencord loader was left untouched; this installer intentionally did NOT run pnpm inject." -ForegroundColor Cyan
        Write-Host "Fully exit and restart Discord to test the diagnostic guard and capture any remaining Badgecord startup stack trace." -ForegroundColor Gray
        Write-Host "Rollback backup: $backupRoot" -ForegroundColor Gray
        Write-Host "Asset cache: %LOCALAPPDATA%\Badgecord\AssetCache\v12.20.91" -ForegroundColor Gray
    }
    catch {
        Write-Warning "Badgecord installation/build failed. Restoring the previous plugin folder and Vencord build."
        if (Test-Path -LiteralPath $targetDir) {
            Remove-Item -LiteralPath $targetDir -Recurse -Force
        }
        if ($hadTargetDir -and (Test-Path -LiteralPath $pluginBackup)) {
            Copy-Item -LiteralPath $pluginBackup -Destination $targetDir -Recurse -Force
        }
        if (Test-Path -LiteralPath $distDir) {
            Remove-Item -LiteralPath $distDir -Recurse -Force
        }
        if ($hadDistDir -and (Test-Path -LiteralPath $distBackup)) {
            Copy-Item -LiteralPath $distBackup -Destination $distDir -Recurse -Force
        }
        throw
    }
