// Badgecord v12.20.9: allow the Badgecord Network host in Discord's renderer CSP.
// The Network server separately applies CORS headers for Discord origins.
// Scope this permission to connect-src for this single HTTPS API host.
import { ConnectSrc, CspPolicies } from "@main/csp";

CspPolicies["j084zpcebg.apps.bot-hosting.cloud"] = ConnectSrc;
