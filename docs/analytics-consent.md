# Optional PostHog analytics

This integration adds one optional purpose to `glassyui.com` and
`pro.glassyui.com`: public-page usage, site interactions and Pro checkout-link
clicks. It does not change checkout, pricing, eligibility, licensing, delivery
or appearance settings. It does not establish completed purchases. `/thanks` is
only a page view.

The two origins are built from separate repositories. This public repository
owns the free-site integration; the private Pro app preserves the same purpose,
choice cookie and SDK privacy contract.

## Collection contract

- `$pageview`, `$pageleave`, `$web_vitals`, `pro_checkout_click`,
  `pro_banner_click`, `pro_banner_impression`, `pro_link_click`,
  `site_link_click` and `site_action` events are permitted. Pageviews and SPA
  exits are manual; document exits and non-attributed Web Vitals use the pinned
  SDK.
- The SDK is lazy-loaded after the permission gate permits collection. No events
  from a disallowed period are queued or replayed after acceptance.
- Events carry a known public path or coarse route family, the canonical Glassy
  UI origin, event time, SDK-owned visitor, session and pageview identifiers,
  the processing basis, browser/device categories, screen dimensions, scroll
  depth, page duration, scalar Web Vitals and a `direct` / `same_site` /
  `external` referrer category. Bounded acquisition source, medium, campaign and
  landing-route fields accompany every permitted event. Dynamic path segments,
  raw query strings, fragments, full referrers and free-form content are
  excluded.
- No person profile is created. Payloads set `$process_person_profile: false`,
  `$geoip_disable: true` and `$ip: '0.0.0.0'`. PostHog still receives connection
  information, including the network IP and browser user agent; payload
  minimization does not eliminate infrastructure processing.
- Autocapture, replay, heatmaps, performance attribution, console recording,
  surveys, flags, experiments and automatic exceptions are disabled. There is no
  advertising, marketing integration or cookieless tracking fallback.
- The SDK's public `before_send` hook replaces SDK delivery with one abortable
  request and always returns `null`. The SDK receives no events to batch, retry
  or flush on shutdown. The application transport has no retry or unload beacon.
  Interaction/exit/vitals requests use fetch keepalive so document closure need
  not cancel delivery; withdrawal still aborts them. The first-party
  `/api/pulse/i/v0/e` route rewrites only to EU ingestion. SDK assets are
  bundled locally, with no remote configuration or dependency requests.
- Withdrawal closes the gate synchronously, invalidates pending SDK loads,
  aborts in-flight application requests and clears optional PostHog storage.
  Already transmitted data cannot be recalled by aborting a browser request.

## Regional decision

**Only trusted United States visits use default-on analytics.**
`REVIEWED_OPT_OUT_COUNTRIES` in `src/lib/analytics/consent.ts` contains only
`US`. The portfolio's broader default-on list is not inherited. EU/EEA, UK,
Switzerland, unknown locations and every other country remain opt-in. A valid
PostHog configuration is required in either mode.

The server trusts `CF-IPCountry` only when the runtime variable
`ANALYTICS_TRUST_CLOUDFLARE_PROXY` is exactly `true` and the immediate
proxy-reported peer matches the 22 pinned
[official Cloudflare IPv4/IPv6 ranges](https://www.cloudflare.com/ips/), checked
with Node's `net.BlockList`. Missing, false or invalid attestation keeps the
country unknown. A request containing `CF-Worker` is also unknown/opt-in. A
trusted reverse proxy must set a single `X-Real-IP` from its TCP peer and remove
client-supplied values and underscore aliases. Recheck that invariant before
retaining the attestation after a proxy change. An arbitrary header or
`X-Forwarded-For` chain never grants a permissive decision. No new geolocation
vendor is added. A missing, malformed or non-Cloudflare peer produces an unknown
country and opt-in. The response's country code is used only for the regional
decision, never stored as a choice or included in analytics events.

The application listener must be reachable only through that trusted proxy. The
proxy must not trust client-supplied forwarding headers. Direct access to the
application would let a client forge the reported peer and invalidate the
country attestation.

The configuration endpoint uses `Cache-Control: private, no-store` and disables
CDN caching; HTML contains no permissive regional decision. US default-on
visitors see an immediately available **Turn off** action. Absence of a choice
remains `undecided` and the basis is `legitimate_interest`; it is never stored
or displayed as explicit consent. A move to an opt-in location requires actual
acceptance. A remembered rejection and Global Privacy Control or Do Not Track
override the regional default and prior acceptance. The Privacy settings control
in either footer allows later acceptance or refusal. An explicit choice is
shared across the two sites for at most 180 days; appearance preferences remain
independent.

Before adding a jurisdiction, record a product-specific assessment of the exact
processing, Article 6 basis, applicable local law, German terminal-storage
rules, notice and objection route. GDPR Article 3(1) still applies to this
German controller's activities; location outside Europe alone does not establish
a legal basis. A reviewed opt-out mode also requires a trusted country path and
proof that the CDN cannot cache a permissive answer for another visitor. Missing
or invalid configuration/location data must remain opt-in with no optional
collection before permission. Update the notices and tests with any approved
change.

## Browser storage

| Name                                | Purpose and contents                                                                                                                               | Scope and lifetime                                                                                                                                         |
| ----------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `glassy-ui-analytics-consent`       | Necessary choice record: `accepted` or `rejected`, `purpose: analytics`, `version: analytics-v2`, `updatedAt`, `expiresAt`. No visitor identifier. | HTTPS production: `Domain=glassyui.com; Path=/; Secure; SameSite=Lax`, shared by the two sites. Localhost: host-only, Secure when HTTPS. Maximum 180 days. |
| `glassyui_analytics_sdk_permission` | Optional SDK technical capture flag (`1`/`0`), written only after the application gate allows initialization. It is not the user's consent record. | Production: `Domain=glassyui.com; Path=/; Secure; SameSite=Lax`; localhost: host-only. Maximum 30 minutes from refresh; removed on withdrawal.             |
| `glassy-ui-preferences`             | Requested appearance/accessibility settings; independent of analytics.                                                                             | Origin-local `localStorage`, no application expiry. Preserved on withdrawal.                                                                               |
| `glassy-ui-docs-platform`           | Requested React / React Native documentation choice; independent of analytics.                                                                     | Origin-local `localStorage`, no application expiry. Preserved on withdrawal.                                                                               |

The SDK uses `persistence: 'cookie'`, `disable_persistence: false`,
`cookie_expiration: 1 / 48` and `split_storage: false`. Its sole visitor cookie,
`ph_glassyui_analytics`, stores the SDK random browser/session identity and the
validated acquisition object. It is shared on
`Domain=glassyui.com; Path=/; Secure; SameSite=Lax` in production and host-only
on localhost. Its expiry is 30 minutes after refresh. There is no
application-generated journey ID, account join or cross-session stitching.
Browser identities are not unique people.

The SDK also uses the same namespace in session storage for its technical
session properties, plus `_window_id`, `_primary_window_exists` and
`_session_registered_properties` variants. These remain limited to the browser
session and are removed on withdrawal. Local storage is not used for identity.
Blocked SDK cookies disable event delivery with a visible console warning; there
is no memory-identity measurement fallback.

A pinned SDK patch makes `save_referrer: false` also suppress search-term
storage and makes the session-source manager omit raw entry URL/referrer when
both automatic attribution switches are disabled. Application acquisition labels
are independently validated. Do not remove that patch while enabling cookie
persistence; `before_send` alone cannot prevent SDK storage of raw URLs.

Optional cleanup removes these owned names from cookies, local storage and
session storage. No SDK key grants permission. Cookie expiry is not provider
event deletion. Notice version `analytics-v2` requires renewed acceptance for
older acceptances in opt-in locations. Earlier refusals remain refusals. The US
regional default remains separate from explicit acceptance.

## Acquisition and campaign attribution

`acquisition.ts` owns the bounded data shape. Every existing page, navigation,
copy, signup and Pro-intent event carries `acquisition_source`,
`acquisition_medium`, `acquisition_campaign` and `acquisition_landing_path`.
Validated equivalents also populate `utm_source`, `utm_medium`, `utm_campaign`
and a canonical `$referring_domain` for PostHog reporting. These standard fields
contain derived labels, not raw URL parameters or referrers.

Known hostname groups map to X, GitHub, Google, Bing, DuckDuckGo, LinkedIn,
Reddit and YouTube. Exact hosts and their subdomains are matched at hostname
boundaries; unknown sources become `other`. The full referring URL, arbitrary
hostname, search terms and private query parameters are never retained. An
untagged X referrer maps to `x` / `social`; this does not prove organic rather
than untagged paid distribution. Source loss is recorded as `direct`.

The one registered paid campaign is the exact tuple `utm_source=x`,
`utm_medium=paid_social`, `utm_campaign=x-launch`. A future separately
authorized ad can use
`https://glassyui.com/?utm_source=x&utm_medium=paid_social&utm_campaign=x-launch`.
Each parameter must occur exactly once. Other combinations are ignored rather
than accepted as free-form strings. Register a new campaign explicitly in this
module and verify it before using its link. A recognized paid tuple describes
the tagged arrival; it is not a verified click, charge or incremental lift.

The first permitted acquisition is retained across SPA navigation, reloads and
free-to-Pro navigation through the SDK cookie. A new valid tagged arrival can
replace it. Each event refreshes last activity; after 30 minutes of inactivity,
old acquisition expires. A newly active open document without a fresh arrival
uses `direct`; it cannot revive an expired campaign. Refusal, withdrawal,
DNT/GPC or a stricter region clears all optional state through the existing
gate. No pre-permission events or raw arrival data are queued for later
delivery.

The US-only assessment now includes a 30-minute first-party SDK cookie and
bounded source-to-action analysis within permitted public-page use. The purpose
is to evaluate navigation and campaign interest before further ad spend. This
uses the existing Article 6(1)(f) assessment and immediate objection route; it
introduces no ad-provider pixel, exchange, profile, fingerprint or payment join.
The German device-access caveat and unknown-location opt-in rule remain. This
change grants no new country, provider feature or budget authority.

## Configuration

Set `POSTHOG_PROJECT_TOKEN` and `POSTHOG_HOST` as runtime-only variables. The
upstream host must be `https://eu.i.posthog.com`; the client receives only the
fixed first-party `/api/pulse` path; missing, invalid or other-host
configuration disables tracking. The project token is public client
configuration. Personal/admin keys never belong in this endpoint or client code.
Set `ANALYTICS_TRUST_CLOUDFLARE_PROXY=true` only after verifying the
reverse-proxy trust invariant above.

## Verification

The decision and browser scripts exercise unknown/EU/UK locations, acceptance,
rejection, reload, navigation, withdrawal, shared-subdomain choices,
session/pageview identity, exit duration/scroll, real browser Web Vitals,
first-party routing, refused/old/ expired preferences, GPC/DNT, absent
configuration and untrusted country headers. US opt-out checks distinguish
`legitimate_interest` from explicit consent and verify that remembered refusal
and GPC/DNT override the default. Regional checks cover Cloudflare country
replacement, trusted proxy peers and public-origin header spoofing; forged or
unavailable region data must not enable default-on collection. Browser checks
inspect both network traffic and storage, including interrupted SDK
loading/delivery and preservation of appearance/documentation choices. Keyboard
and mobile interactions are part of the browser check. Keep actual command
results and artifact locations in the PR, rather than treating this list as
passing evidence.

## Sources checked on October 4, 2026

- [PostHog JavaScript SDK documentation](https://posthog.com/docs/libraries/js),
  [official documentation source](https://github.com/PostHog/posthog.com/blob/master/contents/docs/libraries/js/index.mdx)
  and installed `posthog-js` 1.434.15 source. Its technical consent cookie name
  is exactly `consent_persistence_name`; the SDK boolean is not proof of a UI
  choice.
- [PostHog DPA](https://posthog.com/dpa) and
  [subprocessors](https://posthog.com/subprocessors). The EU Cloud storage
  listing specifies Germany; worldwide infrastructure processing is also
  disclosed.
- [PostHog event-retention API contract](https://posthog.com/docs/api/events-retention):
  describes a read-only plan-based queryable window, not a deletion guarantee.
- [PostHog event-retention documentation source](https://github.com/PostHog/posthog.com/blob/master/contents/docs/data/events-retention.mdx):
  paid plans provide a seven-year query window; this does not delete older data,
  and a shorter window is not available as a deletion mechanism.
- [German TDDDG Section 25](https://www.gesetze-im-internet.de/ttdsg/__25.html)
  and [GDPR](https://eur-lex.europa.eu/eli/reg/2016/679/oj/eng), especially
  Articles 3, 6, 7, 13 and 28. The EUR-Lex HTML reader presented a JavaScript
  challenge; the
  [official consolidated PDF](https://eur-lex.europa.eu/legal-content/EN/TXT/PDF/?qid=1789247945921&uri=CELEX%3A02016R0679-20160504)
  supplies the regulation text.

## Web Analytics reporting limits

The minimized transport must preserve `$session_id`, `$window_id`,
`$pageview_id`, previous-page identity, duration and scroll properties. Dropping
these produces pageview events that cannot form Web Analytics sessions.
`$lib_custom_api_host` identifies the first-party transport. Web Vitals retain
numeric values only, excluding DOM attribution and resource URLs. Blog routes
use `/blog` or `/blog/[page]`.

Visitors here mean browsers permitted to run analytics. The short-lived SDK
cookie can preserve identity across reloads and the two Glassy UI hosts while
valid. This is not a count of all human visitors or returning people. Rejected
visits, opt-in visits without acceptance, DNT/GPC, and blocked JavaScript remain
excluded. Historic events missing session IDs cannot be reliably stitched into
sessions after the fact.

## Checking the two applications

Default public CI runs the existing browser owner against the free app only. Its
report explicitly records that Pro and cross-subdomain proof are not part of
that run. For a change affecting both apps, start their standalone servers on
different loopback ports, then run:

```sh
pnpm check:analytics-consent http://127.0.0.1:3100 /absolute/paired-evidence http://127.0.0.1:3102
```

The browser sees the HTTPS production origins while each origin is forwarded to
its actual app. The owner intercepts telemetry and checkout navigation; it makes
no provider or payment write. The paired proof covers shared acceptance,
refusal, withdrawal and checkout-link events. An omitted private target cannot
silently reuse the free server as Pro.

To rerun one browser scenario, pass its name as a fourth argument. Use an empty
third argument for a focused free-only check.

## Interaction coverage

`interactions.ts` owns fixed source/action/outcome/choice/template categories
and safe destinations. The existing permission lifecycle attaches one delegated
link listener and removes it on withdrawal. Banner, template, announcement,
navigation, footer, sidebar and search placement are distinguishable. Primary
and middle clicks emit one intent; context-menu navigation and browser UI are
outside page instrumentation. Demo content is excluded. Install/source copy
emits success or failure from the clipboard boundary. Platform and theme
choices, search opening/result selection and signup request outcomes have
explicit owners. No search terms, email addresses, copied content, labels, query
strings or fragments are collected. Signup acceptance does not mean double
opt-in confirmation. Checkout means link intent, never payment. SDK browser
identities do not establish unique people.

Copy and signup results are bound to the SDK permission window where the action
began. Granting consent during a pending action, or withdrawing and accepting
again, does not revive that action for measurement. The requested copy/signup
itself still works.

## Pro template previews

Opening a card under **Pro template previews** on the home or templates page
displays the Pro dialog and records `site_action` with `source: template`,
`action: pro_preview`, `outcome: opened` and `template`, the template's public
slug from `src/lib/pro-teaser.ts`; any other slug is dropped. Switching
templates in the dialog, from its strip, its steps, the arrow keys or a swipe,
records `outcome: selected` with the new slug; choosing the template already
shown records nothing. The dialog's button links straight to Pro's Stripe
checkout and records `pro_checkout_click` with `source: template`. Checkout
clicks divided by opens give the dialog's click-through rate; a checkout click
is intent, never payment.

## Pro gallery banner impressions and click-through rate

`pro_banner_impression` means at least 50% of the gallery's Pro card intersects
its viewport while the document is visible. It fires once per pageview after
analytics permission, including when a streamed card appears or the layout
changes. Scrolling away and back does not add another impression. A hidden
mobile card, background tab, rejected choice, GPC or DNT produces no impression.
Navigation or withdrawal disconnects the observer; a new gallery pageview can
record a new exposure. This measures viewable placement, not attention or all
people visiting the site.

Both impression and click events use `source: banner`, `destination: pro` and
the existing SDK session, pageview and short-lived browser IDs. Banner
measurement creates no additional identity, storage, text or personal
properties. CTR starts with this deployment; older clicks have no impression
denominator and must not be mixed into it.

For viewer CTR, count distinct SDK browser IDs that have a banner impression,
then the subset with a banner click on an exposed pageview in the same window.
Divide clicking viewers by viewers and multiply by 100. Show no rate when the
denominator is zero. An expired or cleared SDK cookie can count the same person
again. Pageview CTR uses exposed pageviews and the subset with a click; repeated
clicks on one pageview count only once.
