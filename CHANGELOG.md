## [5.5.3](https://github.com/et0and/wwwtom/compare/v5.5.2...v5.5.3) (2026-12-22)


### Bug Fixes

* **rex:** proxy ACME through the Worker and refresh status ([#304](https://github.com/et0and/wwwtom/issues/304)) ([759c30c](https://github.com/et0and/wwwtom/commit/759c30cf75399bbdd05ff680e18fb3707ed07e30))

## [5.5.2](https://github.com/et0and/wwwtom/compare/v5.5.1...v5.5.2) (2026-12-21)


### Bug Fixes

* **deps:** patch high and critical Dependabot alerts ([#303](https://github.com/et0and/wwwtom/issues/303)) ([69581ce](https://github.com/et0and/wwwtom/commit/69581ceb47bbe8129122f67b576aba4d5ae656b9))

## [5.5.1](https://github.com/et0and/wwwtom/compare/v5.5.0...v5.5.1) (2026-12-21)


### Bug Fixes

* **rex:** install Rex from a Worker-fetched archive ([#302](https://github.com/et0and/wwwtom/issues/302)) ([87d8364](https://github.com/et0and/wwwtom/commit/87d8364608e494eb8aa0481f3b549f38200d88ec))

# [5.5.0](https://github.com/et0and/wwwtom/compare/v5.4.0...v5.5.0) (2026-12-21)


### Features

* **rex:** run unkernel Linux and Rex in a Durable Object ([#301](https://github.com/et0and/wwwtom/issues/301)) ([29e4b04](https://github.com/et0and/wwwtom/commit/29e4b047cf001eca52f23afa0b7fee30e3505e3b))

# [5.4.0](https://github.com/et0and/wwwtom/compare/v5.3.0...v5.4.0) (2026-12-19)


### Features

* **yufu:** add routed WebGL shader editor ([#294](https://github.com/et0and/wwwtom/issues/294)) ([81bab29](https://github.com/et0and/wwwtom/commit/81bab29a82134e34a40e15c8b3b8aa7260c72e9a))

# [5.3.0](https://github.com/et0and/wwwtom/compare/v5.2.2...v5.3.0) (2026-12-14)


### Bug Fixes

* **security:** bound image resize parameters and redirects ([#286](https://github.com/et0and/wwwtom/issues/286)) ([14b7a94](https://github.com/et0and/wwwtom/commit/14b7a94b5e13083f84ca3fbb65779bb36ea874ae))
* **security:** constrain guestbook fediverse fetches to the instance origin ([#287](https://github.com/et0and/wwwtom/issues/287)) ([783e820](https://github.com/et0and/wwwtom/commit/783e8207286cb5bf009957d555eb27aaac1604b0))
* **security:** escape script breakouts in JSON-LD output ([#285](https://github.com/et0and/wwwtom/issues/285)) ([cc0663a](https://github.com/et0and/wwwtom/commit/cc0663a98bd9bc7d9fc756cc80505ff6d1e408aa))
* **security:** stop logging guestbook session tokens ([#283](https://github.com/et0and/wwwtom/issues/283)) ([b1b4f3e](https://github.com/et0and/wwwtom/commit/b1b4f3e84caa6bc09c5faeb803cf0b5bca72eff8))
* **workflows:** skip generated Storybook output in repo conventions ([#298](https://github.com/et0and/wwwtom/issues/298)) ([82d09eb](https://github.com/et0and/wwwtom/commit/82d09eb2fb35f527f2df54ed8cfa11784664a881))


### Features

* **ci:** add the mutant.cafe mutation advisory ([#297](https://github.com/et0and/wwwtom/issues/297)) ([cc8a134](https://github.com/et0and/wwwtom/commit/cc8a1343bb7bf89994c441b2052c2a3444e40661))
* **infra:** source TOM_SECRETS from Infisical ([#291](https://github.com/et0and/wwwtom/issues/291)) ([3733edb](https://github.com/et0and/wwwtom/commit/3733edb62bf17e9b4227db8830c9b5675d616d48))

## [5.2.2](https://github.com/et0and/wwwtom/compare/v5.2.1...v5.2.2) (2026-12-06)


### Bug Fixes

* **security:** block remaining VCS, IDE and build metadata probes at the edge ([#282](https://github.com/et0and/wwwtom/issues/282)) ([86020d9](https://github.com/et0and/wwwtom/commit/86020d9ccb5be84cf807434a4975737bf7ba6ab0))

## [5.2.1](https://github.com/et0and/wwwtom/compare/v5.2.0...v5.2.1) (2026-12-06)


### Bug Fixes

* **web:** tag the cached page response so CDN purges work ([#281](https://github.com/et0and/wwwtom/issues/281)) ([7df9676](https://github.com/et0and/wwwtom/commit/7df967666240fe675065de0241347ba97fa16286))

# [5.2.0](https://github.com/et0and/wwwtom/compare/v5.1.0...v5.2.0) (2026-12-06)


### Features

* **yufu:** add the Effect UI app with PR previews ([#280](https://github.com/et0and/wwwtom/issues/280)) ([23d9ba9](https://github.com/et0and/wwwtom/commit/23d9ba939b9b52f0d9b9e68ff995d96924656c1a))

# [5.1.0](https://github.com/et0and/wwwtom/compare/v5.0.3...v5.1.0) (2026-12-05)


### Features

* **web:** tag cached public pages for purge by tag ([#279](https://github.com/et0and/wwwtom/issues/279)) ([01c5261](https://github.com/et0and/wwwtom/commit/01c526105362e5d91f86125e39723b8ca7add6ab))

## [5.0.3](https://github.com/et0and/wwwtom/compare/v5.0.2...v5.0.3) (2026-12-05)


### Performance Improvements

* **web:** serve public index pages from the Workers Cache API ([#278](https://github.com/et0and/wwwtom/issues/278)) ([cd2e065](https://github.com/et0and/wwwtom/commit/cd2e06564a091ca8b32df99d44c7535e3cf281a0))

## [5.0.2](https://github.com/et0and/wwwtom/compare/v5.0.1...v5.0.2) (2026-11-16)


### Bug Fixes

* **adapter:** forward bearer sessions and honour the simulator everywhere ([e612f9e](https://github.com/et0and/wwwtom/commit/e612f9e029ba6ee6b33f0606a7b2d142b17ee9d5))
* **adapter:** keep simulator routing and Effect errors in the arena proxy ([78fd1a6](https://github.com/et0and/wwwtom/commit/78fd1a6dabca4a49bb0e2ee4f41a16e671061d21))

## [5.0.1](https://github.com/et0and/wwwtom/compare/v5.0.0...v5.0.1) (2026-11-14)


### Bug Fixes

* **web:** restamp footer version on every release ([1dc9d36](https://github.com/et0and/wwwtom/commit/1dc9d366185e5a5444ce08938ab6d19fab91e00a))

# [5.0.0](https://github.com/et0and/wwwtom/compare/v4.13.3...v5.0.0) (2026-11-13)


* refactor(monorepo)!: tighten domain invariants and delete dead surfaces ([9a75395](https://github.com/et0and/wwwtom/commit/9a75395523af7354ce20651ae4faa5de1c76be11))


### Bug Fixes

* **workflows:** remove unused helpers after deploy order update ([70631f9](https://github.com/et0and/wwwtom/commit/70631f965d1de99c167923f088c5ffb450f9d24f))


### BREAKING CHANGES

* removes retired CMS surfaces, unsupported tenant routes, unused queue kinds, and dead storage resources; guestbook identity is now server-side.

## [4.13.3](https://github.com/et0and/wwwtom/compare/v4.13.2...v4.13.3) (2026-11-09)


### Bug Fixes

* **storybook:** align Storybook packages on 10.6.6 ([0e3ced0](https://github.com/et0and/wwwtom/commit/0e3ced078304760844bd1be6e4a742bc305d306d)), closes [#249](https://github.com/et0and/wwwtom/issues/249)

## [4.13.2](https://github.com/et0and/wwwtom/compare/v4.13.1...v4.13.2) (2026-11-09)


### Bug Fixes

* **frame:** sleep at night and settle Gavin's speech mood ([112a627](https://github.com/et0and/wwwtom/commit/112a627d78820f1d998eeab921a8dd27c1c9d25a))

## [4.13.1](https://github.com/et0and/wwwtom/compare/v4.13.0...v4.13.1) (2026-11-09)


### Bug Fixes

* **gavin:** redact the OpenCode key and centralize schemas ([f971461](https://github.com/et0and/wwwtom/commit/f971461666e87894207a5f71f0acd9974a064bec))

# [4.13.0](https://github.com/et0and/wwwtom/compare/v4.12.3...v4.13.0) (2026-11-09)


### Bug Fixes

* **firmware:** allocate the poll TLS client after boot ([3d321ff](https://github.com/et0and/wwwtom/commit/3d321fffaf7586bfca5bd010b618f39940015261))
* **frame:** clarify the Gavin activation note ([58cf964](https://github.com/et0and/wwwtom/commit/58cf964baa7f51bf3d5a4897251930e574ee99da))
* **gavin:** address the PR review findings ([2c4eeff](https://github.com/et0and/wwwtom/commit/2c4eeff4c9597a0d0fa3b8d50342df42513e3277))
* **gavin:** call the OpenCode Go responses endpoint ([345af39](https://github.com/et0and/wwwtom/commit/345af39fb510b7a6cf43495f68a6a5deb942ecb9))
* **gavin:** isolate the OpenCode key from adapter env ([f6c602a](https://github.com/et0and/wwwtom/commit/f6c602a42fea793ef96e55eef2fc541e751821c8))
* **ui:** center radio controls in card labels ([f6ebc51](https://github.com/et0and/wwwtom/commit/f6ebc51b6c4bc85432065956c92a4c4e050c1247))


### Features

* **gavin:** add the /frame face and secure OpenCode replies ([5d48600](https://github.com/et0and/wwwtom/commit/5d48600bb556bb77e82b33e2ef29a20ca244c39d))


### Performance Improvements

* **firmware:** poll frame state off the render loop ([0648fe3](https://github.com/et0and/wwwtom/commit/0648fe3e93a6b08dddedc090478cf4e3fec176e2))

## [4.12.3](https://github.com/et0and/wwwtom/compare/v4.12.2...v4.12.3) (2026-11-07)


### Bug Fixes

* **ci:** support Ubuntu 26.04 runners ([f30a931](https://github.com/et0and/wwwtom/commit/f30a931a729d24a692f1031dcd0d2cda25f1d54d))

## [4.12.2](https://github.com/et0and/wwwtom/compare/v4.12.1...v4.12.2) (2026-11-03)


### Bug Fixes

* **utils:** strip trailing slashes without a backtracking regex ([d48e182](https://github.com/et0and/wwwtom/commit/d48e182799f386f07ab651092b9eebd07e4e13a3))

## [4.12.1](https://github.com/et0and/wwwtom/compare/v4.12.0...v4.12.1) (2026-11-03)


### Bug Fixes

* **arena:** stop scanning index pages after the matching batch ([d506709](https://github.com/et0and/wwwtom/commit/d506709210e22decea424ca74e8534a62413233a))


### Performance Improvements

* parallelize independent async reads on hot paths ([2d43530](https://github.com/et0and/wwwtom/commit/2d43530b37d098a1eb297519a6b260a98e7f57e2))

# [4.12.0](https://github.com/et0and/wwwtom/compare/v4.11.1...v4.12.0) (2026-11-03)


### Bug Fixes

* **frame:** clear stale status on mode change ([1e80500](https://github.com/et0and/wwwtom/commit/1e80500a89997b0f5a2ab7913a393cc5ebd8b595))
* **ui:** remove unused inherit radius token ([af449f0](https://github.com/et0and/wwwtom/commit/af449f02b0c85eb872edc3ab6dd42338a1b9a278))
* **ui:** resolve radius tokens as CSS variables ([7799ba5](https://github.com/et0and/wwwtom/commit/7799ba55a7480d1922fb6d4c0cef4b8bff4d37bc))


### Features

* **frame:** explain frame modes and scope their settings ([049ebc2](https://github.com/et0and/wwwtom/commit/049ebc2e0db741b640ae56207f92a889c75a2d9e))

## [4.11.1](https://github.com/et0and/wwwtom/compare/v4.11.0...v4.11.1) (2026-11-02)


### Bug Fixes

* **frame:** defer control content until hydration ([f3817c9](https://github.com/et0and/wwwtom/commit/f3817c96f6eaec75bd28a74cff83e81f9708dc19))

# [4.11.0](https://github.com/et0and/wwwtom/compare/v4.10.3...v4.11.0) (2026-11-02)


### Bug Fixes

* **api:** bind the Tom D1 for frame auth ([a7308d2](https://github.com/et0and/wwwtom/commit/a7308d2fc0a5f86bcd2136d6f884746ec67bcfd2))
* **frame:** address clock, channel, and token review ([396c246](https://github.com/et0and/wwwtom/commit/396c2468d4ab2df59952d06125f4b1e69dd0d406))


### Features

* **frame:** add web-controlled modes ([05ccf17](https://github.com/et0and/wwwtom/commit/05ccf170a7d47af137b74f210634350a39051c2c))

## [4.10.3](https://github.com/et0and/wwwtom/compare/v4.10.2...v4.10.3) (2026-11-02)


### Bug Fixes

* **infra:** adopt the shared TOM_SECRETS secret ([a07b6b2](https://github.com/et0and/wwwtom/commit/a07b6b2fabe46e543170f21a44d52b3139450ae0))

## [4.10.2](https://github.com/et0and/wwwtom/compare/v4.10.1...v4.10.2) (2026-11-02)


### Bug Fixes

* **adapter:** add Open-Meteo weather fallback ([6d79c4f](https://github.com/et0and/wwwtom/commit/6d79c4faa14754b9ff94ca9278fd3faa67582294))
* **adapter:** type the weather JSON boundary ([089eb70](https://github.com/et0and/wwwtom/commit/089eb70cafa83b45432ae5513b967ec850d66c11))

## [4.10.1](https://github.com/et0and/wwwtom/compare/v4.10.0...v4.10.1) (2026-11-02)


### Bug Fixes

* **adapter:** force metric weather units ([fac290f](https://github.com/et0and/wwwtom/commit/fac290f75a5b497f30ab43e7c9bb4dee8be98ebe))
* **frame:** read frames in chunks over TLS ([1ff6afe](https://github.com/et0and/wwwtom/commit/1ff6afe5f26dd98ec63a379babb35165f5ba40d8))
* **frame:** refresh the deck on boot ([505186c](https://github.com/et0and/wwwtom/commit/505186cc780cdb01d1e8921f1b8ad6a2059e97d7))
* **frame:** wire the boot token into the are.na cache key ([f731031](https://github.com/et0and/wwwtom/commit/f731031f788ba2ed1f18209bea1378451ef6ebde))

# [4.10.0](https://github.com/et0and/wwwtom/compare/v4.9.1...v4.10.0) (2026-11-02)


### Bug Fixes

* **adapter:** allow the current are.na image CDN host ([d306d09](https://github.com/et0and/wwwtom/commit/d306d09a6c7a6aea76f0263327008ed7cd24e356))
* **frame:** percent-encode the weather location ([9bdf9a5](https://github.com/et0and/wwwtom/commit/9bdf9a5a13e2ea2ca527137278624678f785529d))
* **frame:** refresh the clock overlay every minute ([26b1168](https://github.com/et0and/wwwtom/commit/26b1168a31c1ba7b4d286a7300549b79c45a3fc0))
* **frame:** sync NZST/NZDT with configTzTime ([10fa024](https://github.com/et0and/wwwtom/commit/10fa024159a31ac14b8118b95f853f23cae2c163))


### Features

* add are.na desk frame with weather overlay ([cbcccd5](https://github.com/et0and/wwwtom/commit/cbcccd5bc1be40c06ff83c2df58e9e8453ad6b12))
* **frame:** add button-switchable display faces ([2aab86c](https://github.com/et0and/wwwtom/commit/2aab86cc11f4e1d50e8cdfe028ea420d404c5228))
* **frame:** paginate the deck through large channels ([12947d1](https://github.com/et0and/wwwtom/commit/12947d1cd884ed9cdf158efeff80a8c1c1562412))

## [4.9.1](https://github.com/et0and/wwwtom/compare/v4.9.0...v4.9.1) (2026-10-26)


### Bug Fixes

* **ci:** diff the PR triage against its merge base ([2cdca25](https://github.com/et0and/wwwtom/commit/2cdca255c27eb0db1296cc15436c08dabb568f0a))
* **ci:** fail fast when the triage agent leaves the checkout ([7f41b64](https://github.com/et0and/wwwtom/commit/7f41b640e6a5ee732301d530dfbf590bfa64dd16))
* **ci:** give the PR triage agent its diff without gh ([f559efa](https://github.com/et0and/wwwtom/commit/f559efac68ab17a5dd0d09ca645d3627ab7ca6a5)), closes [#212](https://github.com/et0and/wwwtom/issues/212) [#215](https://github.com/et0and/wwwtom/issues/215)

# [4.9.0](https://github.com/et0and/wwwtom/compare/v4.8.0...v4.9.0) (2026-10-25)


### Bug Fixes

* **scripts:** retry the infra scan after an analytics budget reset ([872a102](https://github.com/et0and/wwwtom/commit/872a102912de18c075539d0b730e0572c0162e0b))


### Features

* **observability:** enable worker observability for web and sophie ([3c2ae85](https://github.com/et0and/wwwtom/commit/3c2ae85cbd72416be299f9c473a81684e6e89023))

# [4.8.0](https://github.com/et0and/wwwtom/compare/v4.7.13...v4.8.0) (2026-10-24)


### Bug Fixes

* **api:** address Google OAuth broker review findings ([6ad002b](https://github.com/et0and/wwwtom/commit/6ad002b6ba3cf9031bb108480d1274d919406d98))
* **api:** finish OAuth broker review follow-up ([4117658](https://github.com/et0and/wwwtom/commit/4117658a227e3685c3b6aa16d2fcf01e6f27fd39))
* **security:** block firebase admin credential files at the edge ([e2d62ff](https://github.com/et0and/wwwtom/commit/e2d62ff7c34951c36b4b1540f92e95ea4ac7d51e))


### Features

* **api:** add a generic Google OAuth token broker ([8d7157f](https://github.com/et0and/wwwtom/commit/8d7157f00c2ac09a9a181d30f65341e365a25889))

## [4.7.13](https://github.com/et0and/wwwtom/compare/v4.7.12...v4.7.13) (2026-10-24)


### Bug Fixes

* **test:** run vitest once instead of watching ([e34849b](https://github.com/et0and/wwwtom/commit/e34849bbbe241fdb307ac46d1c2277ab6113cfb1))

## [4.7.12](https://github.com/et0and/wwwtom/compare/v4.7.11...v4.7.12) (2026-10-24)


### Bug Fixes

* **security:** disable workers.dev routes on deployed workers ([c493fb0](https://github.com/et0and/wwwtom/commit/c493fb081a280f8abd288c9c75f870f882a7b310))

## [4.7.11](https://github.com/et0and/wwwtom/compare/v4.7.10...v4.7.11) (2026-10-24)


### Bug Fixes

* **web:** preview are.na media attachments ([b443247](https://github.com/et0and/wwwtom/commit/b4432470eb0a29669ddb3989f918277f81ebca7b))

## [4.7.10](https://github.com/et0and/wwwtom/compare/v4.7.9...v4.7.10) (2026-10-23)


### Bug Fixes

* **security:** consolidate the open edge probe PRs ([7dcd0ea](https://github.com/et0and/wwwtom/commit/7dcd0eab6f1b5efbbc8c3e8fb2dc2d88387d6e4d))

## [4.7.9](https://github.com/et0and/wwwtom/compare/v4.7.8...v4.7.9) (2026-10-23)


### Bug Fixes

* **security:** block ssh key, admin and tfstate probes at the edge ([e2a575c](https://github.com/et0and/wwwtom/commit/e2a575c4093d636a71fb5807bc31dfe99fddacc3))

## [4.7.8](https://github.com/et0and/wwwtom/compare/v4.7.7...v4.7.8) (2026-10-23)


### Bug Fixes

* **security:** block agent and repository metadata probes at the edge ([07480aa](https://github.com/et0and/wwwtom/commit/07480aa30f6e664664862c2ac42c3a6123434e87))
* **security:** retire payload.tom.so at the edge ([28b3941](https://github.com/et0and/wwwtom/commit/28b3941bf7cb2cd430c2593481bec176e7008ed1))

## [4.7.7](https://github.com/et0and/wwwtom/compare/v4.7.6...v4.7.7) (2026-10-23)


### Bug Fixes

* **security:** block secret and credential store probes at the edge ([3ef021d](https://github.com/et0and/wwwtom/commit/3ef021dd95e95c63e5d975a58ecf798a54d2af6d))

## [4.7.6](https://github.com/et0and/wwwtom/compare/v4.7.5...v4.7.6) (2026-10-22)


### Bug Fixes

* **scripts:** keep soft hits on our own hosts ([547772b](https://github.com/et0and/wwwtom/commit/547772b5a8ec2a18c07aee0c417bee600b843eb0))
* **security:** block cargo and service-account key probes at the edge ([a1c1b6c](https://github.com/et0and/wwwtom/commit/a1c1b6c93b084d9abdd6652b0cc7071c40e8f2c9))
* **security:** surface every soft hit in the infra scan ([c6689b6](https://github.com/et0and/wwwtom/commit/c6689b655b2bdf07a6a7decf7eb6c34084b8883f)), closes [hi#volume](https://github.com/hi/issues/volume)

## [4.7.5](https://github.com/et0and/wwwtom/compare/v4.7.4...v4.7.5) (2026-10-22)


### Bug Fixes

* **security:** use a Free-plan rate limit expression at the edge ([cd91e43](https://github.com/et0and/wwwtom/commit/cd91e43435245c6158948e6194dd76d1e9c98e97))

## [4.7.4](https://github.com/et0and/wwwtom/compare/v4.7.3...v4.7.4) (2026-10-22)


### Bug Fixes

* **security:** block credential files and .env variants at the edge ([cc23e46](https://github.com/et0and/wwwtom/commit/cc23e4665bfcae014471753658bcbba972a6da01)), closes [#216](https://github.com/et0and/wwwtom/issues/216) [#207](https://github.com/et0and/wwwtom/issues/207) [#211](https://github.com/et0and/wwwtom/issues/211) [#212](https://github.com/et0and/wwwtom/issues/212) [#214](https://github.com/et0and/wwwtom/issues/214)
* **security:** include the colo in edge rate limit characteristics ([6430b02](https://github.com/et0and/wwwtom/commit/6430b02241c5ab6ddac6aeeb278b03933c1e78ac))

## [4.7.3](https://github.com/et0and/wwwtom/compare/v4.7.2...v4.7.3) (2026-10-22)


### Bug Fixes

* **security:** block backup-file probes at the edge ([98d19b4](https://github.com/et0and/wwwtom/commit/98d19b4c5d69ed8342164d3ed2034da569da8902))

## [4.7.2](https://github.com/et0and/wwwtom/compare/v4.7.1...v4.7.2) (2026-10-22)


### Bug Fixes

* **ci:** cap the PR triage agent at 30 minutes ([ec89f8f](https://github.com/et0and/wwwtom/commit/ec89f8f0cc3350effdfe951b6b60e706ac5239dd)), closes [#212](https://github.com/et0and/wwwtom/issues/212)
* **security:** answer every PHP probe at the edge ([dbb197b](https://github.com/et0and/wwwtom/commit/dbb197b850ba1c4468cad7457b3dcdbbe86ba643)), closes [#207](https://github.com/et0and/wwwtom/issues/207)
* **security:** finish destroying orphaned PR previews ([f9710f7](https://github.com/et0and/wwwtom/commit/f9710f7e12a1079391b2c0fa1c03f2521862c363))

## [4.7.1](https://github.com/et0and/wwwtom/compare/v4.7.0...v4.7.1) (2026-10-21)


### Bug Fixes

* **security:** deploy edge rules within free-plan limits ([a84407b](https://github.com/et0and/wwwtom/commit/a84407bd2dac25b28c85556dcd677decb998c466))

# [4.7.0](https://github.com/et0and/wwwtom/compare/v4.6.0...v4.7.0) (2026-10-20)


### Features

* **ci:** triage PRs with an opencode agent on a flash model ([dcc3888](https://github.com/et0and/wwwtom/commit/dcc3888d3b320c221d9697014570d1cb7e03a185))

# [4.6.0](https://github.com/et0and/wwwtom/compare/v4.5.2...v4.6.0) (2026-10-19)


### Bug Fixes

* **sophie:** answer unknown paths with 404, not 200 ([ce521c2](https://github.com/et0and/wwwtom/commit/ce521c2cf7d59a42930a575a32f3012d9709b821))
* **workflows:** deploy the edge stack from production only ([eabd116](https://github.com/et0and/wwwtom/commit/eabd11625d760253a0f9d98447d64452c465d8fc))


### Features

* **security:** answer reconnaissance probes at the edge ([dd10080](https://github.com/et0and/wwwtom/commit/dd10080b802f6117da922baa38596f2f8b27b85b))

## [4.5.2](https://github.com/et0and/wwwtom/compare/v4.5.1...v4.5.2) (2026-10-15)


### Bug Fixes

* **infra:** only the adapter declares the Hyperdrive ([5bbb981](https://github.com/et0and/wwwtom/commit/5bbb981501622bc82e54a5151cd22af702b54fa1))

## [4.5.1](https://github.com/et0and/wwwtom/compare/v4.5.0...v4.5.1) (2026-10-14)


### Bug Fixes

* **e2e:** decode fixture stores at boot and add garden e2e coverage ([94c2aaa](https://github.com/et0and/wwwtom/commit/94c2aaa9ff890d009588fcd5489ad7d3c57bd37e))
* **e2e:** silence CodeQL format-string flag and serve real PNG bytes in garden spec ([24c1fe0](https://github.com/et0and/wwwtom/commit/24c1fe0ed83707ee6356289baada8739c309b893))

# [4.5.0](https://github.com/et0and/wwwtom/compare/v4.4.0...v4.5.0) (2026-10-13)


### Features

* **web:** add cover images for the new Garden pieces ([#188](https://github.com/et0and/wwwtom/issues/188)) ([f57ef67](https://github.com/et0and/wwwtom/commit/f57ef6776f9830e133f4ada87b415269856b4288))

# [4.4.0](https://github.com/et0and/wwwtom/compare/v4.3.0...v4.4.0) (2026-10-13)


### Features

* **web:** make Low and Dust ambient and add noise pieces ([#187](https://github.com/et0and/wwwtom/issues/187)) ([64ec67b](https://github.com/et0and/wwwtom/commit/64ec67bbfa220b56f7179ce5a853b884a53c81bb))

# [4.3.0](https://github.com/et0and/wwwtom/compare/v4.2.0...v4.3.0) (2026-10-11)


### Features

* **web:** widen Garden seed variety ([#186](https://github.com/et0and/wwwtom/issues/186)) ([484eb44](https://github.com/et0and/wwwtom/commit/484eb44a54572148e2814dd7ccdbb9903b5c65f0))

# [4.2.0](https://github.com/et0and/wwwtom/compare/v4.1.2...v4.2.0) (2026-10-10)


### Bug Fixes

* **web,workflows:** resume Garden from lock-screen Play, restore valid opencode model ([9de0f0e](https://github.com/et0and/wwwtom/commit/9de0f0ea3b46147098628c51889e069440a1bb05))
* **web:** drop the Garden media bridge for background playback ([0adc025](https://github.com/et0and/wwwtom/commit/0adc025b4c9e817a5f5d64c12c5a0d08dad9eea0))
* **web:** release the Garden audio bridge cleanly ([c013368](https://github.com/et0and/wwwtom/commit/c013368d5d6a526a1a405665469d75cb61862732))
* **workflows:** do not fail the check when the review agent cannot push ([95f0346](https://github.com/et0and/wwwtom/commit/95f034699dd1bdb40709302ef67a047727e02d7a))
* **workflows:** skip the pre-push hook when the review agent pushes ([cc5713e](https://github.com/et0and/wwwtom/commit/cc5713e02d86d615ed4c26e6ec732da6bacc2595))


### Features

* **web:** add Low and Dust beat pieces to Garden ([ca2721f](https://github.com/et0and/wwwtom/commit/ca2721f9e072a3985a2bc3c8f3cff648176f70d8))
* **web:** keep Garden audio playing in the iOS background ([13a8ddc](https://github.com/et0and/wwwtom/commit/13a8ddcf42fccbc40c3c2b7bbbe0801f0427d290))
* **web:** make Low and Dust raw noise with clipped beats ([f1d799f](https://github.com/et0and/wwwtom/commit/f1d799f08bac1a8d39f2bba7b958f5b7d20dfd3b))

## [4.1.2](https://github.com/et0and/wwwtom/compare/v4.1.1...v4.1.2) (2026-10-10)


### Bug Fixes

* **workflows:** set up Node and enable husky for the agent jobs ([3026d5e](https://github.com/et0and/wwwtom/commit/3026d5eab091fb250d0fbb9d1cb675745e4826a8))

## [4.1.1](https://github.com/et0and/wwwtom/compare/v4.1.0...v4.1.1) (2026-10-10)


### Bug Fixes

* **workflows:** use a valid opencode model id ([df1e57a](https://github.com/et0and/wwwtom/commit/df1e57a484fa8ae7ad78ad2f7560eeb550ee20d5))

# [4.1.0](https://github.com/et0and/wwwtom/compare/v4.0.2...v4.1.0) (2026-10-09)


### Bug Fixes

* **web:** retry the Garden engine after a failed load ([c44d457](https://github.com/et0and/wwwtom/commit/c44d4572d3a09ea4d9161112b5a320267e0d03bc))
* **workflows:** rebase before the PR review agent pushes ([3d33ffe](https://github.com/et0and/wwwtom/commit/3d33ffec52b12d068a984d21c637c2dca13eaf26))


### Features

* **web:** add a dot-matrix meter and CDN covers to Garden ([b4d5f6d](https://github.com/et0and/wwwtom/commit/b4d5f6d66f82037a015902d77911056a646cf115))
* **web:** add Seed, a seeded generative music page ([a602c56](https://github.com/et0and/wwwtom/commit/a602c569d57f14cdd389136499bf076a4ea2888d))
* **web:** polish the Garden player controls and tiles ([fef83f9](https://github.com/et0and/wwwtom/commit/fef83f9f6180cf0300620ebf98417f460899cf20))

## [4.0.2](https://github.com/et0and/wwwtom/compare/v4.0.1...v4.0.2) (2026-10-08)


### Bug Fixes

* **workflows:** set up Node in the PR review address job ([07d8b47](https://github.com/et0and/wwwtom/commit/07d8b475e2f7a21f9727ac181bdb97c07d0e2791))

## [4.0.1](https://github.com/et0and/wwwtom/compare/v4.0.0...v4.0.1) (2026-10-06)


### Bug Fixes

* **workflows:** raise Node heap for Storybook build on Namespace runners ([a78df52](https://github.com/et0and/wwwtom/commit/a78df52792a7fbaa8b17114b4a49fd51a768298f))

# [4.0.0](https://github.com/et0and/wwwtom/compare/v3.11.4...v4.0.0) (2026-10-05)


### Bug Fixes

* **apps:** emit the StyleX stylesheet in all three apps ([158bfbc](https://github.com/et0and/wwwtom/commit/158bfbc1e2e33d4d1903762f722bf5ea99faa442))
* **apps:** load token and preflight layers by declaring [@import](https://github.com/import) before [@stylex](https://github.com/stylex) ([2ffd5d6](https://github.com/et0and/wwwtom/commit/2ffd5d682ac9faab9f96a9a34eb007af4e0d0711))
* **ci:** report the preview smoke instead of failing every PR ([b1c1673](https://github.com/et0and/wwwtom/commit/b1c16732f472f9b1d54af096c440a4b43bd0b6c7))
* **infra:** decode the PR number so preview comments post ([2ca93c5](https://github.com/et0and/wwwtom/commit/2ca93c5df9a20c76cf818cbfa697ac291c198ea0))
* **infra:** expose deploy:preview at the repo root ([42d56ac](https://github.com/et0and/wwwtom/commit/42d56ac3d04fd12593fef66494cd4dfe54a85d7c))
* **ui:** make Combobox chips removable, and migrate Combobox to StyleX ([e58a097](https://github.com/et0and/wwwtom/commit/e58a0978ef1a58ac726ed75cfae87c93d66832c2))
* **ui:** put the reset in a base layer and inline font weights ([23e8053](https://github.com/et0and/wwwtom/commit/23e805381275848dc9fedce03dea222d8f43232c))
* **ui:** resolve font weights to real values ([debd533](https://github.com/et0and/wwwtom/commit/debd5335ee7163fa37c914e7ed99db32bb8783f3))
* **ui:** restore the baseline reset that Tailwind's preflight provided ([a0e00ec](https://github.com/et0and/wwwtom/commit/a0e00ec5db7a768bf92eaa4a2f489987b1b3cb72))
* **ui:** wire Field labels to their controls, and add missing option highlighting ([5fd60c0](https://github.com/et0and/wwwtom/commit/5fd60c0281ac32f890f011e79ca52fbf3a603fb2))
* **web:** keep Eden treaty wire timestamps as strings ([728b064](https://github.com/et0and/wwwtom/commit/728b064683912c68bb9799ccb10cc3a6b6ca6f0e))
* **web:** keep prose element defaults below the StyleX layers ([b81e507](https://github.com/et0and/wwwtom/commit/b81e507f99aed22bfd47bc10a2f58a4eefb7cbfd))
* **web:** order the reset below the prose defaults ([74d0cd8](https://github.com/et0and/wwwtom/commit/74d0cd85dd7619e0ac630a060fedcda1477b79d4))
* **web:** restore the page heading scale ([fcf26f0](https://github.com/et0and/wwwtom/commit/fcf26f04fb3f76bd889273874c2547f76db79c56))


### Features

* **infra:** one consolidated preview comment, smoke-tested ([12b32eb](https://github.com/et0and/wwwtom/commit/12b32ebc60766aafd40f731ad29c7925ecfb1574))


### Reverts

* **ci:** drop the preview smoke job, keep e2e on the simulator ([fddbe88](https://github.com/et0and/wwwtom/commit/fddbe88be5aa82220d19fcbad41cc4bee43d5937))


### BREAKING CHANGES

* **web:** sophie.st post dates and the editor history panel read
the same revived Dates and render empty until this deploys.

## [3.11.4](https://github.com/et0and/wwwtom/compare/v3.11.3...v3.11.4) (2026-10-02)


### Bug Fixes

* **ui:** walk light DOM in the dismissable layer containment check ([5fd05d9](https://github.com/et0and/wwwtom/commit/5fd05d949d8e7caa716484528701ca99d714a5c2))

## [3.11.3](https://github.com/et0and/wwwtom/compare/v3.11.2...v3.11.3) (2026-10-02)


### Bug Fixes

* **adapter:** decode the simulator guestbook envelope, not a bare array ([cf08e17](https://github.com/et0and/wwwtom/commit/cf08e17587be996269dddd7e71a54cc99441c78c))
* **infra:** scheme-aware Hyperdrive port and schema-bound header parsing ([992bdf0](https://github.com/et0and/wwwtom/commit/992bdf0a02572ddecbd8f661a9126dd8412e7b77))

## [3.11.2](https://github.com/et0and/wwwtom/compare/v3.11.1...v3.11.2) (2026-09-30)


### Bug Fixes

* **e2e:** drop stale store references after Polar removal ([e2a7fef](https://github.com/et0and/wwwtom/commit/e2a7fef4c8f899cb660baf24ac4a4b8de6b657ea))

## [3.11.1](https://github.com/et0and/wwwtom/compare/v3.11.0...v3.11.1) (2026-09-29)


### Bug Fixes

* **ui:** restore iconRegistry export in storybook generator ([14e29ab](https://github.com/et0and/wwwtom/commit/14e29ab8e4d810ced87e7a58e29a760803e97fc7))

# [3.11.0](https://github.com/et0and/wwwtom/compare/v3.10.1...v3.11.0) (2026-09-24)


### Bug Fixes

* **storybook:** restore component CSS and improve docs ([1c9278c](https://github.com/et0and/wwwtom/commit/1c9278cdca4e4dd363e84dff215a837182ec40f0))
* **tests:** allow extra time for slow component suites ([18ce475](https://github.com/et0and/wwwtom/commit/18ce475ed9f6c25f5c6f39748c9c414a479ebde2))
* **ui:** correct defects flagged in kumo parity review triage ([bac1150](https://github.com/et0and/wwwtom/commit/bac1150aed99e71027f1356be55d6665326656c7))
* **ui:** correct interactive-primitive defects flagged in review triage ([9f9fa8a](https://github.com/et0and/wwwtom/commit/9f9fa8a0ba788e9ba1e319d37b2380e47bd9e6a4))
* **ui:** match kumo-ui visual parity across TomUI components ([ac4d268](https://github.com/et0and/wwwtom/commit/ac4d26899070d8ecb361819390a95a31a533aff9))
* **workflows:** deploy storybook to staging and production ([4a78b5c](https://github.com/et0and/wwwtom/commit/4a78b5c27f4275b12c2e6c7c87dd0a28c5309e91))


### Features

* **icons:** add @tom/icons Phosphor icon library ([1e22c91](https://github.com/et0and/wwwtom/commit/1e22c91cdf78e54df8eb231ebbcff351ab87c24e))
* **storybook:** browse all icons with select control ([2403359](https://github.com/et0and/wwwtom/commit/2403359397035227fed3837733c62eed55e581b8))
* **storybook:** render @tom/icons in Storybook ([b287c09](https://github.com/et0and/wwwtom/commit/b287c09c3eece56741719da3bde720788d330f09))
* **ui:** hand-roll Solid 2 interactive behavior for TomUI ([68eae23](https://github.com/et0and/wwwtom/commit/68eae23dc8315fea94d10b93d0246cb30ef4f7cd))

## [3.10.1](https://github.com/et0and/wwwtom/compare/v3.10.0...v3.10.1) (2026-09-24)


### Bug Fixes

* **web:** remove nav background colors ([5c2251d](https://github.com/et0and/wwwtom/commit/5c2251d8f6d357ea7263451fa5706df0ae8e8d7d))

# [3.10.0](https://github.com/et0and/wwwtom/compare/v3.9.0...v3.10.0) (2026-09-23)


### Bug Fixes

* **web:** drop the footer background on desktop ([f29d2bb](https://github.com/et0and/wwwtom/commit/f29d2bb5024e0d2a608e219de05358af94184ba5))
* **web:** drop the sticky chrome hairlines ([fbea2e1](https://github.com/et0and/wwwtom/commit/fbea2e1499deabaee8e551d28b28ca266b7b4050))


### Features

* **web:** pin the nav and footer on desktop ([427c172](https://github.com/et0and/wwwtom/commit/427c172b9977277b959179805aa053a92f1d2c13))

# [3.9.0](https://github.com/et0and/wwwtom/compare/v3.8.1...v3.9.0) (2026-09-22)


### Bug Fixes

* **web:** hide footer version stamp unless version and hash are both set ([2a2c18c](https://github.com/et0and/wwwtom/commit/2a2c18cb70b3560967c74dc236dc0b3a61d32c73))


### Features

* **web:** stamp deployed version and commit hash in the footer ([73dc0a7](https://github.com/et0and/wwwtom/commit/73dc0a7d440280ca34a38fa9e9ffb6bc5316e6c9))

## [3.8.1](https://github.com/et0and/wwwtom/compare/v3.8.0...v3.8.1) (2026-09-22)


### Bug Fixes

* **review:** bound page-probe concurrency, keep image dims, lazy-load takumi fully ([de7c16f](https://github.com/et0and/wwwtom/commit/de7c16f3d9eb33c796c13b385e71b11549c40584))
* **review:** correct mistaken assumptions in perf/caching work ([c7f9ea2](https://github.com/et0and/wwwtom/commit/c7f9ea2f4c282467f3f078595f67695937f2b57d))
* **web:** revert speculative preconnect links ([131d6c2](https://github.com/et0and/wwwtom/commit/131d6c2389c0c6c2d70282bd0b2091ec341efb96))


### Performance Improvements

* **caching:** raise TTLs, memoize env reads, fix N+1, centralize cache headers ([b83dfdd](https://github.com/et0and/wwwtom/commit/b83dfdd330a85003b5f8468696339080a06a8550))

# [3.8.0](https://github.com/et0and/wwwtom/compare/v3.7.0...v3.8.0) (2026-09-21)


### Features

* **workflows:** generate the remaining workflows from definitions ([eaf7d10](https://github.com/et0and/wwwtom/commit/eaf7d1016062bc22ab2a2f0ba2f0f46924009c69))

# [3.7.0](https://github.com/et0and/wwwtom/compare/v3.6.0...v3.7.0) (2026-09-21)


### Bug Fixes

* **arena:** harden slugs, cache retry, and block renderers ([5a7a9e5](https://github.com/et0and/wwwtom/commit/5a7a9e55f901537fd039555fb9c0937d09bbc84b))
* **ci:** keep the classifier triage off the failure path ([eb36507](https://github.com/et0and/wwwtom/commit/eb36507f9fa0a7e36dfa95c0cb3fb284be72bf1d))


### Features

* **web:** serve Tom's posts and works from are.na ([4eed76a](https://github.com/et0and/wwwtom/commit/4eed76a2c27e08c1213eed0cc49fedde29600082))

# [3.6.0](https://github.com/et0and/wwwtom/compare/v3.5.0...v3.6.0) (2026-09-21)


### Features

* **workflows:** generate GitHub Actions YAML from Effect definitions ([d11098b](https://github.com/et0and/wwwtom/commit/d11098b4bf0665d9e347696d62bb3922ec608b6b))

# [3.5.0](https://github.com/et0and/wwwtom/compare/v3.4.1...v3.5.0) (2026-09-20)


### Features

* **ci:** address the first triage of a PR automatically ([b1f7a14](https://github.com/et0and/wwwtom/commit/b1f7a145945c01a480e9819f4a93b92320c182b0))

## [3.4.1](https://github.com/et0and/wwwtom/compare/v3.4.0...v3.4.1) (2026-09-20)


### Bug Fixes

* **ci:** keep an in-flight classifier agent run from being cancelled ([c272930](https://github.com/et0and/wwwtom/commit/c27293087fc4043d5f551b9f028327c4b6e0ba5a))

# [3.4.0](https://github.com/et0and/wwwtom/compare/v3.3.0...v3.4.0) (2026-09-20)


### Features

* **ci:** add a classifier triage review-response hook ([5e29864](https://github.com/et0and/wwwtom/commit/5e29864cfbd87bb0800f2a6add693b0c67314d15))

# [3.3.0](https://github.com/et0and/wwwtom/compare/v3.2.3...v3.3.0) (2026-09-20)


### Bug Fixes

* **ci:** skip triage until the script lands on the base branch ([416b8c1](https://github.com/et0and/wwwtom/commit/416b8c1a83a27c6eb05e96df439ca7e35d175f8d))


### Features

* **ci:** triage PR changed files with classifier.dev ([90d694f](https://github.com/et0and/wwwtom/commit/90d694f4e187fb172a1c143c1ab5d57055f8803f))

## [3.2.3](https://github.com/et0and/wwwtom/compare/v3.2.2...v3.2.3) (2026-09-15)


### Bug Fixes

* **infra:** repair the GTM http test after the decode-path refactor ([a86bb13](https://github.com/et0and/wwwtom/commit/a86bb138d99143488d2cfc1d2b507c4c3f24241f))

## [3.2.2](https://github.com/et0and/wwwtom/compare/v3.2.1...v3.2.2) (2026-09-15)


### Bug Fixes

* **e2e:** repair stale editor locators and the sign-in redirect stub ([6c38763](https://github.com/et0and/wwwtom/commit/6c387637a5d6433e07b4f5646ef61a818778b70b))

## [3.2.1](https://github.com/et0and/wwwtom/compare/v3.2.0...v3.2.1) (2026-09-15)


### Bug Fixes

* **editor:** keep insert dialogs inside narrow viewports ([9e475d7](https://github.com/et0and/wwwtom/commit/9e475d7af247b42c002cea1fc347ea16a9787e28))
* **infra:** give Sophie production its own CMS database ([c75e001](https://github.com/et0and/wwwtom/commit/c75e00159f5d8c3485a4edde77e749c65c1deba5))
* **og:** drop the developer template and brand the no-referer fallback ([190e292](https://github.com/et0and/wwwtom/commit/190e292ddef23ba3d27a944fe7a0da81648e1d2f))

## [3.2.1](https://github.com/et0and/wwwtom/compare/v3.2.0...v3.2.1) (2026-09-15)


### Bug Fixes

* **editor:** keep insert dialogs inside narrow viewports ([9e475d7](https://github.com/et0and/wwwtom/commit/9e475d7af247b42c002cea1fc347ea16a9787e28))
* **og:** drop the developer template and brand the no-referer fallback ([190e292](https://github.com/et0and/wwwtom/commit/190e292ddef23ba3d27a944fe7a0da81648e1d2f))

# [3.2.0](https://github.com/et0and/wwwtom/compare/v3.1.3...v3.2.0) (2026-09-15)


### Bug Fixes

* **ui:** pin the brand OG template so crawlers get the brand card ([6a22bfb](https://github.com/et0and/wwwtom/commit/6a22bfb48f292f73fe2f652487c296ba6e6dd255))


### Features

* **editor:** responsive toolbar and dialog insert flows ([8abc6fa](https://github.com/et0and/wwwtom/commit/8abc6fa75e5d0f5bcc2b60f3d2fc1a3c081bfc04))

## [3.1.3](https://github.com/et0and/wwwtom/compare/v3.1.2...v3.1.3) (2026-09-15)


### Bug Fixes

* **cms:** unlock drafts for signed-in readers and fail closed without a session ([2eb42a8](https://github.com/et0and/wwwtom/commit/2eb42a83e0e814573c5c246fb569d2a3b484858f))

## [3.1.2](https://github.com/et0and/wwwtom/compare/v3.1.1...v3.1.2) (2026-09-15)


### Bug Fixes

* **ci:** deploy editor and sophie from the deploy workflow ([412e48e](https://github.com/et0and/wwwtom/commit/412e48e5ebdbd47cf4bebfaf2601759857774bf7))

## [3.1.1](https://github.com/et0and/wwwtom/compare/v3.1.0...v3.1.1) (2026-09-14)


### Bug Fixes

* **ui:** keep dropdown open when its trigger is pressed ([9243f75](https://github.com/et0and/wwwtom/commit/9243f7580a33106d304578a3cfb0f14b6d298b65))
* **web:** lock page scroll behind the mobile menu ([7ec2d33](https://github.com/et0and/wwwtom/commit/7ec2d33485e4a1643fd5a47f716124e4573b8dbd))
* **web:** lock page scroll in the mobile menu ([8bafa80](https://github.com/et0and/wwwtom/commit/8bafa80d493da003cdda3eedc896d170d8a5056e))
* **web:** make the mobile menu a full-page panel ([b2b15d2](https://github.com/et0and/wwwtom/commit/b2b15d2b84a39e0dd5d7c84ebb283eede67cf157))
* **web:** square the mobile menu and enlarge its links ([ac05344](https://github.com/et0and/wwwtom/commit/ac053447b80e7bfc9bdc2cb61c2ba7f5a42fb0de))
* **web:** use the TomUI surface token for the full-page menu ([0b7634b](https://github.com/et0and/wwwtom/commit/0b7634b09c53623425bef2fd64854357b536d24c))

# [3.1.0](https://github.com/et0and/wwwtom/compare/v3.0.5...v3.1.0) (2026-09-14)


### Bug Fixes

* **apps:** re-render cached route data on identity change ([1070c6d](https://github.com/et0and/wwwtom/commit/1070c6d2eb6c4079470ee85e88982a892691ddf4))
* **ui:** read Metadata props in reactive scopes ([d3e7ba4](https://github.com/et0and/wwwtom/commit/d3e7ba45ecd9188fc66cad55c920d1359b9a8d08))


### Features

* **ui:** cross-fade route changes with the View Transition API ([5fc8749](https://github.com/et0and/wwwtom/commit/5fc8749d6ba685d9c79ef7f4455cf99442f9c987))

## [3.0.5](https://github.com/et0and/wwwtom/compare/v3.0.4...v3.0.5) (2026-09-12)


### Bug Fixes

* **utils:** strip trailing slashes before the OTEL /collector/event suffix ([e198302](https://github.com/et0and/wwwtom/commit/e198302819f232bdfccb6572107a51e3ea0f5b1d))

## [3.0.4](https://github.com/et0and/wwwtom/compare/v3.0.3...v3.0.4) (2026-09-11)


### Bug Fixes

* **web,sophie:** fail loud on missing request-scoped query client ([aa86c3c](https://github.com/et0and/wwwtom/commit/aa86c3c9ffb829dcd9105ad2d5a4a29fdb1f15c8))

## [3.0.3](https://github.com/et0and/wwwtom/compare/v3.0.2...v3.0.3) (2026-09-10)


### Bug Fixes

* **ci,db,e2e,sophie:** resolve 5 typecheck errors and gate CI on typecheck ([594ddce](https://github.com/et0and/wwwtom/commit/594ddce7a269a2abf98c6d92eab3545d4943d7d1))

## [3.0.2](https://github.com/et0and/wwwtom/compare/v3.0.1...v3.0.2) (2026-09-10)


### Bug Fixes

* **simulator:** serve post/work summary fixtures ([9d4eac6](https://github.com/et0and/wwwtom/commit/9d4eac62f981148a7fad3653c901bc758c3f2313))
* **web:** drop placeholderData that wedged posts pagination ([3c3e7ce](https://github.com/et0and/wwwtom/commit/3c3e7cec92e5c943118eaa975f80ebb7c1f9a66d))


### Performance Improvements

* **cms:** cold-start posts/work indexes and detail pages ([807e631](https://github.com/et0and/wwwtom/commit/807e6312941d5fabaca4b77ff473a8ebc26a9f45))

## [3.0.1](https://github.com/et0and/wwwtom/compare/v3.0.0...v3.0.1) (2026-09-10)


### Bug Fixes

* **storybook:** point preview to flattened color-mode export ([61e6df2](https://github.com/et0and/wwwtom/commit/61e6df258998acc33011af8e415acaf145363a56))

# [3.0.0](https://github.com/et0and/wwwtom/compare/v2.8.1...v3.0.0) (2026-09-08)


### Bug Fixes

* **adapter:** trust localhost origins when the worker itself runs locally ([677e013](https://github.com/et0and/wwwtom/commit/677e013e76d1e0587701ba6e9b0d8a9bec3ad1b9))
* **api:** bundle OG fonts in the worker, drop runtime CDN fetches ([b3fc662](https://github.com/et0and/wwwtom/commit/b3fc662492af88e66260ebb60686c7565154132f))
* **api:** load OG fonts via ASSETS binding, fall back to same-origin fetch ([a96cb9f](https://github.com/et0and/wwwtom/commit/a96cb9f4a1e3f168bc9a086bd919ff343a4ca373))
* **api:** log error without missing cause property ([a0c08f2](https://github.com/et0and/wwwtom/commit/a0c08f2ff2a7149a123fe713f8a8f278c51bae21))
* **api:** serve OG fonts as worker static assets, drop generated base64 ([2ff078f](https://github.com/et0and/wwwtom/commit/2ff078ff626a818d30b5148d2d4ea125fc458bb3))
* **auth:** reject lookalike domains in OG template select and CORS tests ([7c0d79a](https://github.com/et0and/wwwtom/commit/7c0d79a939ee887564bd62aa3b19b5f4295974b5))
* **auth:** trust preview editors via wildcard patterns, not stage names ([468ee1a](https://github.com/et0and/wwwtom/commit/468ee1a48f9c91b44ca8996bf3f22a0561e7794c))
* **editor:** render Spinner in Camus sign-in button while signing in ([f808af6](https://github.com/et0and/wwwtom/commit/f808af6a9eeb4224df43bcf8823904c23f68a254))
* **preview:** authenticate preview CMS editors through dev adapters ([2e173c0](https://github.com/et0and/wwwtom/commit/2e173c062b99055a6bbfeceaeca17e01af9192d7))
* **sophie:** explicit Google keys on worker env, drop Sophie Hyperdrive ([6d4a7f8](https://github.com/et0and/wwwtom/commit/6d4a7f8bcb591da98166df7425496d847d41a668))


### Features

* **editor:** spinner and press feedback on Camus sign-in button ([d19b21b](https://github.com/et0and/wwwtom/commit/d19b21b6a13bbe2519013e81425586aa46848b7b))
* **sophie:** isolated Camus CMS + SSR frontend for sophie.st ([30854f5](https://github.com/et0and/wwwtom/commit/30854f5265b1622a8d1ab84699c03d5e4bbf3889))


### BREAKING CHANGES

* **sophie:** deploys now require TOM_CMS_ADMIN_EMAILS and
SOPHIE_CMS_ADMIN_EMAILS in TOM_SECRETS (fail closed without them).

## [2.8.1](https://github.com/et0and/wwwtom/compare/v2.8.0...v2.8.1) (2026-09-07)


### Bug Fixes

* **schemas:** allow null Payload media thumbnail and focal fields ([c0ef036](https://github.com/et0and/wwwtom/commit/c0ef036485bceccdf8797f3ef57209f73b861d45))

# [2.8.0](https://github.com/et0and/wwwtom/compare/v2.7.0...v2.8.0) (2026-09-06)


### Features

* **editor:** desktop two-column layouts and WYSIWYG canvas ([fa0303e](https://github.com/et0and/wwwtom/commit/fa0303e8cf96c8210c02db86480b28d78e20b95d))

# [2.7.0](https://github.com/et0and/wwwtom/compare/v2.6.2...v2.7.0) (2026-09-06)


### Bug Fixes

* **web:** sanitize Arena HTML client-side so SSR never touches DOMParser ([7efde07](https://github.com/et0and/wwwtom/commit/7efde076659f2151a4605156ee9637496cc15030))


### Features

* **tomui:** port Kumo components to Solid TomUI and wire into web and editor ([98d9a81](https://github.com/et0and/wwwtom/commit/98d9a815341a2e95cb1db2c49a122859f313f8f2))

## [2.6.2](https://github.com/et0and/wwwtom/compare/v2.6.1...v2.6.2) (2026-09-06)


### Bug Fixes

* **auth:** let explicit worker env override the admin allowlist ([525eb2d](https://github.com/et0and/wwwtom/commit/525eb2d4c81a2a18f29b80be24f338c2ab7d5baa))

## [2.6.1](https://github.com/et0and/wwwtom/compare/v2.6.0...v2.6.1) (2026-09-06)


### Bug Fixes

* **infra:** use a fresh database for the production CMS ([041daa0](https://github.com/et0and/wwwtom/commit/041daa00aacf172deb7bb208b23e2f73f6602cae))

# [2.6.0](https://github.com/et0and/wwwtom/compare/v2.5.1...v2.6.0) (2026-09-06)


### Bug Fixes

* **cms:** address security review findings ([0d4c1cd](https://github.com/et0and/wwwtom/commit/0d4c1cd873e5d87273b683fa02a330fa70545d3f))
* **tests:** allow a minute for cold Shiki init in CI ([5b63299](https://github.com/et0and/wwwtom/commit/5b63299558e5e3994533f47b0e19b21f398b4e09))


### Features

* **cms:** add dev-copy migration script for staging and production ([b3e813d](https://github.com/et0and/wwwtom/commit/b3e813dc62b0aec88deeaad745395fc10e4dd7ee))
* **cms:** replace Payload with Tiptap CMS on D1+R2 ([ee25a1a](https://github.com/et0and/wwwtom/commit/ee25a1a2c9df33c0b3d3e76a62ea9d686949f061))
* **preview:** point PR previews at the dev database and bucket ([dcf864a](https://github.com/et0and/wwwtom/commit/dcf864aa31fd666010899ce1cb60c35a1dbb6f25))
* **preview:** seed preview content from dev on deploy ([3a132c0](https://github.com/et0and/wwwtom/commit/3a132c079e109a87d9bab59eb4e5ab68b519a066))

## [2.5.1](https://github.com/et0and/wwwtom/compare/v2.5.0...v2.5.1) (2026-09-05)


### Bug Fixes

* **ci:** remove staging e2e nightly and repair preview sweep query ([a7badda](https://github.com/et0and/wwwtom/commit/a7baddaf1f7eaefb21c50688629cc953bfbd6a11))

# [2.5.0](https://github.com/et0and/wwwtom/compare/v2.4.2...v2.5.0) (2026-09-03)


### Bug Fixes

* **typecheck:** resolve Effect diagnostics failing root typecheck ([d277522](https://github.com/et0and/wwwtom/commit/d2775221deaf4c076149140ee0ccdec048ceb9c0))


### Features

* **logging:** include request context and URL on logs and spans ([f37e862](https://github.com/et0and/wwwtom/commit/f37e86274dca65a3739828607c7de693885e83cc))

## [2.4.2](https://github.com/et0and/wwwtom/compare/v2.4.1...v2.4.2) (2026-09-03)


### Bug Fixes

* **ci:** destroy previews on close and sweep orphans ([f0020ac](https://github.com/et0and/wwwtom/commit/f0020ac8fd49db762552a4c23404b104824e53ec))

## [2.4.1](https://github.com/et0and/wwwtom/compare/v2.4.0...v2.4.1) (2026-09-03)


### Bug Fixes

* **ci:** destroy each PR preview stack independently ([998d2c5](https://github.com/et0and/wwwtom/commit/998d2c5e9220736036afdee45258155d5183774e))

# [2.4.0](https://github.com/et0and/wwwtom/compare/v2.3.0...v2.4.0) (2026-09-03)


### Features

* **telegram:** alert on 5xx with env, request context and dashboard links ([#121](https://github.com/et0and/wwwtom/issues/121)) ([34dae45](https://github.com/et0and/wwwtom/commit/34dae456a98d09ede851efb0c504e030a18c2fd6))

# [2.3.0](https://github.com/et0and/wwwtom/compare/v2.2.1...v2.3.0) (2026-09-03)


### Bug Fixes

* **infra:** let preview destroys converge by owning the work queue in shared ([5e0b557](https://github.com/et0and/wwwtom/commit/5e0b55765f33f33b7a525b52ad1ad4fe18f744b7))
* **infra:** use RFC 9457 problem details in turbo cache and runner workers ([79e0d55](https://github.com/et0and/wwwtom/commit/79e0d550c2aa47919f10d685484961e0868364ab))


### Features

* **api,adapter:** adopt RFC 9457 problem details for error responses ([1919d42](https://github.com/et0and/wwwtom/commit/1919d42727d5924eeb8935b57bc8343af72d1cc6))

## [2.2.1](https://github.com/et0and/wwwtom/compare/v2.2.0...v2.2.1) (2026-09-02)


### Bug Fixes

* **e2e:** retry staging suite through Cloudflare bot-protection blocks ([075d1a2](https://github.com/et0and/wwwtom/commit/075d1a2536c1d51e4b760ba3bde0b1aea02d0a76))

# [2.2.0](https://github.com/et0and/wwwtom/compare/v2.1.0...v2.2.0) (2026-09-01)


### Features

* **queue:** wire guestbook sign alerts through the tom work queue ([bfe4ee0](https://github.com/et0and/wwwtom/commit/bfe4ee094433358220b48293c9e8060c8263b5e2))

# [2.1.0](https://github.com/et0and/wwwtom/compare/v2.0.0...v2.1.0) (2026-08-30)


### Bug Fixes

* **infra:** give turbo KV namespace a distinct logical id ([471db84](https://github.com/et0and/wwwtom/commit/471db8447f156c6e283a19707b60417243b9d5db))


### Features

* **infra:** KV-backed Turborepo remote cache ([dc47110](https://github.com/et0and/wwwtom/commit/dc47110c5c43b02b0f804cfe4925ac4327bbf409))
* **infra:** rename turborepo cache to infra/turbo with HMAC signing ([84732fc](https://github.com/et0and/wwwtom/commit/84732fcf12d14838951a2768dffac0eb5d70eda9))

# [2.0.0](https://github.com/et0and/wwwtom/compare/v1.100.1...v2.0.0) (2026-08-30)


* feat(web)!: migrate Solid 1 and SolidStart to Solid 2 core ([5b065a0](https://github.com/et0and/wwwtom/commit/5b065a0b9c38a67d9d364516a9f1677946fe8587))


### Bug Fixes

* **og:** accept commas in OG image title and summary params ([53b522d](https://github.com/et0and/wwwtom/commit/53b522d6b801395b834d93f7e1bb9f8056bd3e0d))


### BREAKING CHANGES

* SolidStart is removed from apps/web. The app now runs on
Solid 2 core: @solidjs/web renderer, explicit createRouter route table,
@solidjs/meta 1, @tanstack/solid-query 6, and @solidjs/vite-plugin start
mode (SSR + middleware) replacing the SolidStart handler, file routes, and
"use server" adapter functions. Server functions are gone - routes call
the adapter directly; feed/sitemap/robots are served by the middleware.
Each SSR request owns a per-request query cache (node:async_hooks scopes),
making the e2e suite fully parallel.

Verification: 53 unit tests + 29 e2e tests pass; production build and
vite preview SSR verified.

## [1.100.1](https://github.com/et0and/wwwtom/compare/v1.100.0...v1.100.1) (2026-08-27)


### Bug Fixes

* **lint:** reduce gtm provider complexity and ignore generated paths ([1a8ebe9](https://github.com/et0and/wwwtom/commit/1a8ebe9e6fd40eb78c50bc90b0734a3b5a09d98c))

# [1.100.0](https://github.com/et0and/wwwtom/compare/v1.99.0...v1.100.0) (2026-08-25)


### Bug Fixes

* **adapter:** harden CORS tests against timing flake ([6694eea](https://github.com/et0and/wwwtom/commit/6694eead253878677dd34f6a71cbc0cc0f7fad61))
* **lint:** resolve oxlint failures across cms and sophie ([4cbd1f7](https://github.com/et0and/wwwtom/commit/4cbd1f714e5fb2435d8c11b75b959aa0e9ae056b))


### Features

* **infra/gtm:** add Variable, Folder and Version providers ([e4c5661](https://github.com/et0and/wwwtom/commit/e4c5661f6d302848e7ab5d62544246014cfa2846)), closes [#108](https://github.com/et0and/wwwtom/issues/108) [#109](https://github.com/et0and/wwwtom/issues/109)
* **infra/gtm:** expose read-only fields and expand Trigger per discovery ([cd79db6](https://github.com/et0and/wwwtom/commit/cd79db682204dfbbbe80f82fbb1230236e34de3d))
* **infra:** add GTM alchemy resource providers (foundation slice) ([8f0367d](https://github.com/et0and/wwwtom/commit/8f0367d5bd4949b6ce204ec80bfdb84fe84e810b))

# [1.99.0](https://github.com/et0and/wwwtom/compare/v1.98.1...v1.99.0) (2026-08-17)


### Bug Fixes

* **web:** restore single solid-js@1.9.12 in the lockfile ([4e92eff](https://github.com/et0and/wwwtom/commit/4e92eff20570204563f1bab52d8821e7d802d42c))


### Features

* **e2e:** add nightly Playwright fixture-store suite ([03ac5b2](https://github.com/et0and/wwwtom/commit/03ac5b251196142ae53bdf0bcca9637c9d72823a))

## [1.98.1](https://github.com/et0and/wwwtom/compare/v1.98.0...v1.98.1) (2026-08-16)


### Bug Fixes

* **utils:** accept secrets-store bindings with extra properties ([dfd6f1f](https://github.com/et0and/wwwtom/commit/dfd6f1fec0791ccdbc18017631b575f4dfc8dcd1))

# [1.98.0](https://github.com/et0and/wwwtom/compare/v1.97.4...v1.98.0) (2026-08-16)


### Features

* **infra,utils:** wire IaC-minted Axiom ingest token into workers ([722a105](https://github.com/et0and/wwwtom/commit/722a10569b87b537570b317577a2c4e1d8e71b8b))

## [1.97.4](https://github.com/et0and/wwwtom/compare/v1.97.3...v1.97.4) (2026-08-15)


### Bug Fixes

* **infra:** let Axiom dataset replacement actually delete legacy datasets ([49c8ee4](https://github.com/et0and/wwwtom/commit/49c8ee4d72582381a6d863b281b91c8452064824))

## [1.97.3](https://github.com/et0and/wwwtom/compare/v1.97.2...v1.97.3) (2026-08-15)


### Bug Fixes

* **infra:** declare Axiom datasets as otel kinds (deliberate one-time replace) ([329ac41](https://github.com/et0and/wwwtom/commit/329ac41c140d76abfe37af27b79c9cab89e5d4a7))

## [1.97.2](https://github.com/et0and/wwwtom/compare/v1.97.1...v1.97.2) (2026-08-15)


### Bug Fixes

* **infra:** declare Axiom datasets as axiom:events:v1 to match reality ([78596d5](https://github.com/et0and/wwwtom/commit/78596d52d8861c4f0c57700ea0c0aa073b6ebaf2))

## [1.97.1](https://github.com/et0and/wwwtom/compare/v1.97.0...v1.97.1) (2026-08-15)


### Bug Fixes

* **infra:** adopt pre-existing Axiom datasets in production shared deploy ([abb3fd6](https://github.com/et0and/wwwtom/commit/abb3fd604647beec72c9ade919739b6fce8525f2))

# [1.97.0](https://github.com/et0and/wwwtom/compare/v1.96.1...v1.97.0) (2026-08-15)


### Features

* **infra:** manage Axiom datasets and ingest token via shared stack ([de6329c](https://github.com/et0and/wwwtom/commit/de6329cb10a714aba7c8b5e7b96819d185dac955))

## [1.96.1](https://github.com/et0and/wwwtom/compare/v1.96.0...v1.96.1) (2026-08-15)


### Bug Fixes

* more slop removal around err handling ([79cafcb](https://github.com/et0and/wwwtom/commit/79cafcb36480c33f338b767ec58e3d95ae519615))

# [1.96.0](https://github.com/et0and/wwwtom/compare/v1.95.2...v1.96.0) (2026-08-14)


### Bug Fixes

* tidy husky ([4402122](https://github.com/et0and/wwwtom/commit/4402122ecde14b9bb13fe1ab9ae53443c1e413fc))


### Features

* **infra:** enable self hosted runner on cloudflare ([39da99f](https://github.com/et0and/wwwtom/commit/39da99fde5bb9716880183979d8faee9f8994171))

## [1.95.2](https://github.com/et0and/wwwtom/compare/v1.95.1...v1.95.2) (2026-08-13)


### Bug Fixes

* **web:** render og/title meta on post and work pages ([9690a03](https://github.com/et0and/wwwtom/commit/9690a036f32a9fb869223c181c749871dd67a9f4))

## [1.95.1](https://github.com/et0and/wwwtom/compare/v1.95.0...v1.95.1) (2026-08-13)


### Bug Fixes

* **api:** make OG image route public ([8a95577](https://github.com/et0and/wwwtom/commit/8a955776c7012e3be5d41eeed2da423999333859))
* **web:** point og:image at the public adapter proxy ([27015be](https://github.com/et0and/wwwtom/commit/27015beb44b2d14e40207dba0c8aa3bbbcc03afa))

# [1.95.0](https://github.com/et0and/wwwtom/compare/v1.94.5...v1.95.0) (2026-08-13)


### Features

* auth on api ([72d3537](https://github.com/et0and/wwwtom/commit/72d353777be9256f80e84563f87465b21118b93f))

## [1.94.5](https://github.com/et0and/wwwtom/compare/v1.94.4...v1.94.5) (2026-08-13)


### Bug Fixes

* **web:** bound adapter SSR latency and lazy-load heavy adapter deps ([ee8ea53](https://github.com/et0and/wwwtom/commit/ee8ea53b159982dbd60136555e16290963057ba5))

## [1.94.4](https://github.com/et0and/wwwtom/compare/v1.94.3...v1.94.4) (2026-08-13)


### Bug Fixes

* **infra:** retain shared TOM_SECRETS secret on destroy ([2b90f3d](https://github.com/et0and/wwwtom/commit/2b90f3d042a51ba9ad26a25ebc9193805b7ed733))

## [1.94.3](https://github.com/et0and/wwwtom/compare/v1.94.2...v1.94.3) (2026-08-13)


### Bug Fixes

* **ci:** provide GITHUB_TOKEN to preview deploy for comment posting ([50a22b6](https://github.com/et0and/wwwtom/commit/50a22b65f51203c2c17dca69d5414939c812cf87))
* **web:** render are.na media types correctly in carousels ([c02b01a](https://github.com/et0and/wwwtom/commit/c02b01acc30373199c1bbf34260a10e1def780c6))

## [1.94.2](https://github.com/et0and/wwwtom/compare/v1.94.1...v1.94.2) (2026-08-13)


### Bug Fixes

* **ci:** only mirror to SourceHut on dev pushes ([4c85c97](https://github.com/et0and/wwwtom/commit/4c85c975007a5d4601020cd7fd7a44ac3f8755f0))

## [1.94.1](https://github.com/et0and/wwwtom/compare/v1.94.0...v1.94.1) (2026-08-13)


### Bug Fixes

* **infra:** bump alchemy to 2.0.0-beta.72 for effect beta.105 compat ([6ebfa72](https://github.com/et0and/wwwtom/commit/6ebfa72142075ea212910f25e399e0253a1149ab))

# [1.94.0](https://github.com/et0and/wwwtom/compare/v1.93.0...v1.94.0) (2026-08-12)


### Features

* **lint:** add anti-slop oxlint plugin and lint every package ([e572466](https://github.com/et0and/wwwtom/commit/e5724667c8afc63ed683078923c89767aac78910))

# [1.93.0](https://github.com/et0and/wwwtom/compare/v1.92.3...v1.93.0) (2026-08-12)


### Features

* **infra:** add generic tom work queue with DLQ ([64be7e4](https://github.com/et0and/wwwtom/commit/64be7e47aa245ab9919bf72b26eae1bc299289df))
* **queue:** type work queue messages with Effect Schema ([e6d20ed](https://github.com/et0and/wwwtom/commit/e6d20ed613dcd7c9e4fdcfdf7344928f41f4e0d3))

## [1.92.3](https://github.com/et0and/wwwtom/compare/v1.92.2...v1.92.3) (2026-08-09)


### Bug Fixes

* **ci:** pass yes flag from shared ([b89a488](https://github.com/et0and/wwwtom/commit/b89a48861e621cf388b77c31413a6fe7eb4b4eb5))
* rem ext deps ([16aeec8](https://github.com/et0and/wwwtom/commit/16aeec8d75e440ab9fbba435f0c55065a403e879))

## [1.92.2](https://github.com/et0and/wwwtom/compare/v1.92.1...v1.92.2) (2026-08-09)


### Bug Fixes

* **web:** fix work fetching ([570317a](https://github.com/et0and/wwwtom/commit/570317a7aac90f41d2940b51c9dc3c6867f652ae))
* **web:** fix work fetching ([730c454](https://github.com/et0and/wwwtom/commit/730c454b92c9c7d212a282f506eb29d2f709bc56))

## [1.92.1](https://github.com/et0and/wwwtom/compare/v1.92.0...v1.92.1) (2026-08-09)


### Bug Fixes

* **ci:** fix deploys ([a12d130](https://github.com/et0and/wwwtom/commit/a12d130a221d64fa05cf68e4ee8c378757ce7e4f))

# [1.92.0](https://github.com/et0and/wwwtom/compare/v1.91.5...v1.92.0) (2026-08-09)


### Bug Fixes

* **ci:** deps ([5e4d392](https://github.com/et0and/wwwtom/commit/5e4d392f9f79eecd54e224d2f1a672ae75c63bc7))


### Features

* **adapter, api, web, packages:** enabled otel ([c1b1d05](https://github.com/et0and/wwwtom/commit/c1b1d053733db0abebc5437edc45c820b60aefdd))

## [1.91.5](https://github.com/et0and/wwwtom/compare/v1.91.4...v1.91.5) (2026-08-09)


### Bug Fixes

* **ci:** new oxlint rules ([817c156](https://github.com/et0and/wwwtom/commit/817c156f192e4b58a0d7d315a8022ab7e98afce4))

## [1.91.4](https://github.com/et0and/wwwtom/compare/v1.91.3...v1.91.4) (2026-08-09)


### Bug Fixes

* oxlint rule no barrels ([067acc4](https://github.com/et0and/wwwtom/commit/067acc4f52957981b19c36fe036f92216670c590))

## [1.91.3](https://github.com/et0and/wwwtom/compare/v1.91.2...v1.91.3) (2026-08-09)

### Bug Fixes

- fix ci deploys ([bc26819](https://github.com/et0and/wwwtom/commit/bc268190dd5f6552701bc463b0034c3bc4d23275))
- fix ci deploys ([40bae3e](https://github.com/et0and/wwwtom/commit/40bae3e128983c898d8b35866c624779db1c7992))

## [1.91.2](https://github.com/et0and/wwwtom/compare/v1.91.1...v1.91.2) (2026-08-09)

### Bug Fixes

- hanging deps ([2003795](https://github.com/et0and/wwwtom/commit/20037955cf23c13962132b6b8e6d3ea5d4769631))

## [1.91.1](https://github.com/et0and/wwwtom/compare/v1.91.0...v1.91.1) (2026-08-09)

### Bug Fixes

- **infra, packages:** oxlint rule for no type dropping slop ([46a90d9](https://github.com/et0and/wwwtom/commit/46a90d971aa5436a30250729ec75b4276ee83a75))

# [1.91.0](https://github.com/et0and/wwwtom/compare/v1.90.0...v1.91.0) (2026-08-03)

### Bug Fixes

- **ci:** misspell ([8a2b1f1](https://github.com/et0and/wwwtom/commit/8a2b1f1573ae91305943e408e9b641d299e45996))

### Features

- **ci:** automatic deploys with alchemy ([70d7a1c](https://github.com/et0and/wwwtom/commit/70d7a1c19ab1671a04075f1d0fefdd7f09dc417f))

# [1.90.0](https://github.com/et0and/wwwtom/compare/v1.89.0...v1.90.0) (2026-08-02)

### Bug Fixes

- **ci:** correct ALCHEMY_STAGE env in manual deploy workflow ([7088db5](https://github.com/et0and/wwwtom/commit/7088db5ef02f5a038a02bbc8370c19b09b4f531f))
- **margaret:** no per project pnpm vers ([f15059b](https://github.com/et0and/wwwtom/commit/f15059b6b1c61c3ed705d846983dcbe48d672793))
- pnpm action ([53d1f4d](https://github.com/et0and/wwwtom/commit/53d1f4d5154d470c88959fc3f114e38a467847ab))
- **web:** expose cloudflare env bindings to solidstart handler ([d7e5f92](https://github.com/et0and/wwwtom/commit/d7e5f92c1cf785838b746976a7c623e99dc17eb0))
- **web:** fix tests ([cf3d1a4](https://github.com/et0and/wwwtom/commit/cf3d1a439af70ce742f62e33aeca9c7345a4b1c8))
- **web:** further clean up of deps ([155dbc9](https://github.com/et0and/wwwtom/commit/155dbc980718db3191a8b0ebb46f7a52a1a6258e))
- **web:** register solidstart middleware for cloudflare env ([d6a7b15](https://github.com/et0and/wwwtom/commit/d6a7b156aaa0f2c6d4e1d4aa4c0e6e31d9f2f77e))
- whoops pnpm vers ([c803b23](https://github.com/et0and/wwwtom/commit/c803b237b2eaf12df81111ecf75b7dd1baa72f96))

### Features

- **api, web, infra:** init alchemy, update effect v4 ([43bf56f](https://github.com/et0and/wwwtom/commit/43bf56fad033d9141242203dfe330e54a7454156))
- **ci:** setup deployment pipeline ([5037def](https://github.com/et0and/wwwtom/commit/5037def530bff5d1d73bf1f6650c30177f0e4513))

# [1.89.0](https://github.com/et0and/wwwtom/compare/v1.88.1...v1.89.0) (2026-07-18)

### Bug Fixes

- **ci:** rem hardcoded pnpm ver from release ([e9bd4ad](https://github.com/et0and/wwwtom/commit/e9bd4add2076b4b2ba0e3aea1db737e5373a7b4a))
- **web:** rem random windows files ([a9b96fb](https://github.com/et0and/wwwtom/commit/a9b96fb808f20ba832933751209ca11dbbc9ce4c))

### Features

- **web:** add signature ([6087a46](https://github.com/et0and/wwwtom/commit/6087a4619d08dcac7d3d9cdbfdba0f425c2f8983))

## [1.88.1](https://github.com/et0and/wwwtom/compare/v1.88.0...v1.88.1) (2026-05-22)

### Bug Fixes

- **web:** defer stream for post and work detail routes to ensure OG meta tags render in SSR head ([7f85c09](https://github.com/et0and/wwwtom/commit/7f85c0900c6e2fb29952784dab40d38cc12576df))

# [1.88.0](https://github.com/et0and/wwwtom/compare/v1.87.0...v1.88.0) (2026-05-21)

### Features

- **web:** apply text-animation blur-in skill ([d3ffb52](https://github.com/et0and/wwwtom/commit/d3ffb52a006b3394512c24b64e2c34fb2d0e451a))

# [1.87.0](https://github.com/et0and/wwwtom/compare/v1.86.0...v1.87.0) (2026-05-17)

### Bug Fixes

- **apps:** big refactor ([7198b90](https://github.com/et0and/wwwtom/commit/7198b904a7c168988fdc1d202c68195fb98a6318))
- **ci:** set allowBuilds to true in pnpm-workspace.yaml ([dd6f592](https://github.com/et0and/wwwtom/commit/dd6f59232ec8bbbd5d3fff88e2d8234ef7da5735))
- **web:** add missing workspace dependencies to fix Cloudflare build ([21ad153](https://github.com/et0and/wwwtom/commit/21ad153db2589528cdd1e1e511362738f78e96e7))
- **web:** arena client sdk update ([b23358d](https://github.com/et0and/wwwtom/commit/b23358d3eed173a2def374c9a06aa90a50ba7d91))
- **web:** update deps, fix build ([500f2d8](https://github.com/et0and/wwwtom/commit/500f2d8f6bee1780f23ea733cec0a89df3e6e139))

### Features

- **all:** migrate to pnpm ([48def83](https://github.com/et0and/wwwtom/commit/48def8325a3075af29197dd2ebf1a807d65048c4))

# [1.86.0](https://github.com/et0and/wwwtom/compare/v1.85.0...v1.86.0) (2026-05-10)

### Features

- **web:** homepage content ([e6dd3be](https://github.com/et0and/wwwtom/commit/e6dd3bea06f4fd51cc936b10d60205a00b62e322))

# [1.85.0](https://github.com/et0and/wwwtom/compare/v1.84.0...v1.85.0) (2026-05-04)

### Features

- **margaret:** simplify store ([53d610e](https://github.com/et0and/wwwtom/commit/53d610e2316c34d81aa4e2deb5a1fb43027047cd))

# [1.84.0](https://github.com/et0and/wwwtom/compare/v1.83.1...v1.84.0) (2026-04-24)

### Bug Fixes

- lockfile ([7049833](https://github.com/et0and/wwwtom/commit/7049833c290f7ecc553be779b4b5febde2971a0d))
- **margaret:** minor clean up ([9686af4](https://github.com/et0and/wwwtom/commit/9686af4f7b612f1d9a630dbc8f183bbead5af8b4))

### Features

- **lucy:** add cache headers for product routes and API ([0e36109](https://github.com/et0and/wwwtom/commit/0e361099cd00ac075733d54e5d2327878cc30545))
- **lucy:** add Effect error handling and logger ([24d6211](https://github.com/et0and/wwwtom/commit/24d62119d97df634a784a8dfaf4ba4e95844e5b0))
- **lucy:** add revalidation API route and afterDelete hook ([0dff7cd](https://github.com/et0and/wwwtom/commit/0dff7cd18bd91719abd75a3fd52036fc4f0ff7da))
- **lucy:** init lucy store ([e662ae6](https://github.com/et0and/wwwtom/commit/e662ae663b67476e2de778c456f45de94f6a4bc5))
- **margaret:** frontend of shop ([5816bf9](https://github.com/et0and/wwwtom/commit/5816bf9be7db23cc92c6d3bea0eeaa1fdd92bae9))
- **margaret:** productionise ([4bdba96](https://github.com/et0and/wwwtom/commit/4bdba968acbce7b1dc026564bc4c39becdbbf2d8))

## [1.83.1](https://github.com/et0and/wwwtom/compare/v1.83.0...v1.83.1) (2026-04-14)

### Bug Fixes

- **web:** better caching ([f9e4f4c](https://github.com/et0and/wwwtom/commit/f9e4f4cd98409c3c2a64790fa98f213aa6e99997))

# [1.83.0](https://github.com/et0and/wwwtom/compare/v1.82.4...v1.83.0) (2026-04-13)

### Features

- **sophie:** post pagination ([a66988d](https://github.com/et0and/wwwtom/commit/a66988d736ac4c6586a23ca9933a0bb101c2b739))

## [1.82.4](https://github.com/et0and/wwwtom/compare/v1.82.3...v1.82.4) (2026-04-13)

### Bug Fixes

- **sophie:** bad use of revalidate path, I love Next ([73c525f](https://github.com/et0and/wwwtom/commit/73c525feb73d46ea9627ebb171dc15fc16a0abe0))

## [1.82.3](https://github.com/et0and/wwwtom/compare/v1.82.2...v1.82.3) (2026-04-08)

### Bug Fixes

- update action workflows ([2eae60e](https://github.com/et0and/wwwtom/commit/2eae60e298d58c60fb12ae2825348b0ceb578bda))

## [1.82.2](https://github.com/et0and/wwwtom/compare/v1.82.1...v1.82.2) (2026-04-08)

### Bug Fixes

- **sophie:** ppr sophie cms ([25ce1b9](https://github.com/et0and/wwwtom/commit/25ce1b997a1ddd93bc4dcce24c8d92d055e96470))
- **sophie:** ppr, isr fix ([f0ca1fc](https://github.com/et0and/wwwtom/commit/f0ca1fc5ef5ff973378afc1ccabeb10e5b54fd57))

## [1.82.1](https://github.com/et0and/wwwtom/compare/v1.82.0...v1.82.1) (2026-04-02)

### Bug Fixes

- **sophie:** user migration ([ab7db30](https://github.com/et0and/wwwtom/commit/ab7db3030252852f847126020e82874ff00239f7))

# [1.82.0](https://github.com/et0and/wwwtom/compare/v1.81.0...v1.82.0) (2026-04-01)

### Bug Fixes

- **ci:** bad syntax ([0b3f2cd](https://github.com/et0and/wwwtom/commit/0b3f2cd86d169fec6ed06ab292fac295b05295c6))
- **ci:** harden oc bot invocation ([f52e9a3](https://github.com/et0and/wwwtom/commit/f52e9a319fb203353f9aebcd2ef8bcf03b5c03c5))
- **cms:** it was the db ([a510d78](https://github.com/et0and/wwwtom/commit/a510d789b5a9a62a240ced9a6355008c34201e62))
- **effect:** resolve yieldable error and Effect.fn lint issues ([fad5642](https://github.com/et0and/wwwtom/commit/fad5642f8c457fa50d22baa24f7e4bae2c53275c))
- fix precommit hook ([e0436dd](https://github.com/et0and/wwwtom/commit/e0436dd25400dbc1134ae4f5fb4ae618e2a08f3d))
- **sophie:** bad copy pasta ([569eba8](https://github.com/et0and/wwwtom/commit/569eba8e7137fba2f15f821c950d80133c18da9c))
- **sophie:** clean up cms config ([a833264](https://github.com/et0and/wwwtom/commit/a83326468aba5025917a1312a3021425ae82340c))
- **sophie:** rem stale script ([fa74b2c](https://github.com/et0and/wwwtom/commit/fa74b2cb400dd509ede55ec35265b199fcb7f9a4))
- **test:** fix de tests ([0c901a1](https://github.com/et0and/wwwtom/commit/0c901a19c9b07bfd87c9e8cf0852c98c12724f15))
- unblock releases ([8870e4d](https://github.com/et0and/wwwtom/commit/8870e4dd016c4edb869d5a25ae2cfade6bddcafa))
- **web:** effect linting ([d3e2a67](https://github.com/et0and/wwwtom/commit/d3e2a673a3a9fcc6d02be8a603b5c841527796bd))

### Features

- **haptics:** replace local implementation with web-haptics ([ae5aa09](https://github.com/et0and/wwwtom/commit/ae5aa097a7d1237afbe43c33c3eae9539e077e31))
- **sophie:** media payload blocks ([d39b942](https://github.com/et0and/wwwtom/commit/d39b94222b7db8cbde006e747f9051f4fbe017da))

# [1.81.0](https://github.com/et0and/wwwtom/compare/v1.80.1...v1.81.0) (2026-03-21)

### Bug Fixes

- **sophie:** broken deploy and build ([9c14e11](https://github.com/et0and/wwwtom/commit/9c14e11c0d110d75d55ddaf99ab519daf68449e7))

### Features

- **sophie:** add sophie app, rem old docs site ([8898744](https://github.com/et0and/wwwtom/commit/8898744a2bf0a5492e0e89d8d15a3402e642f0c2))
- **sophie:** init landing page ([fd8017d](https://github.com/et0and/wwwtom/commit/fd8017d76ca05e6c87122853530f5e1b1b3f17ee))

## [1.80.1](https://github.com/et0and/wwwtom/compare/v1.80.0...v1.80.1) (2026-03-20)

### Bug Fixes

- reactivity ([c7c9620](https://github.com/et0and/wwwtom/commit/c7c9620e21cdb1ad9dcf70702fda66db984fa777))

# [1.80.0](https://github.com/et0and/wwwtom/compare/v1.79.9...v1.80.0) (2026-03-20)

### Features

- **effect:** migrate services and errors to Effect patterns ([d1f6a9a](https://github.com/et0and/wwwtom/commit/d1f6a9a19e15963ca29a82e1a49237cacf734ac1))

## [1.79.9](https://github.com/et0and/wwwtom/compare/v1.79.8...v1.79.9) (2026-03-13)

### Bug Fixes

- **packages:** use type safe const obj, not loose enums ([70dcb4c](https://github.com/et0and/wwwtom/commit/70dcb4c5bc3c7d441992c03c777075d2b55eb23e))

## [1.79.8](https://github.com/et0and/wwwtom/compare/v1.79.7...v1.79.8) (2026-03-09)

### Bug Fixes

- **web:** fetch from client if ss fetch fails ([2b4a6ea](https://github.com/et0and/wwwtom/commit/2b4a6eaa9c717b8aade45fd36b68c8bfd90a1b2f))

## [1.79.7](https://github.com/et0and/wwwtom/compare/v1.79.6...v1.79.7) (2026-03-09)

### Bug Fixes

- 😔 ([0bebb3e](https://github.com/et0and/wwwtom/commit/0bebb3ea50c8ae274dc5e3315b0a9acb0a7c481f))

## [1.79.6](https://github.com/et0and/wwwtom/compare/v1.79.5...v1.79.6) (2026-03-09)

### Bug Fixes

- harden client ([b7d9478](https://github.com/et0and/wwwtom/commit/b7d9478ec2bee6385d5a0de4b90e4f480c6de920))

## [1.79.5](https://github.com/et0and/wwwtom/compare/v1.79.4...v1.79.5) (2026-03-09)

### Bug Fixes

- **pkgs:** more arena fixes ([8f2cae4](https://github.com/et0and/wwwtom/commit/8f2cae4f7de39870ff57406d1fa6c31088124a71))

## [1.79.4](https://github.com/et0and/wwwtom/compare/v1.79.3...v1.79.4) (2026-03-09)

### Bug Fixes

- token fetch ([252fa4d](https://github.com/et0and/wwwtom/commit/252fa4d58a656f53264d4c50cb8685ec8b187b3d))

## [1.79.3](https://github.com/et0and/wwwtom/compare/v1.79.2...v1.79.3) (2026-03-08)

### Bug Fixes

- new arena schema ([389a0f4](https://github.com/et0and/wwwtom/commit/389a0f4218704cd98f1df2b6693240c9bb910d05))

## [1.79.2](https://github.com/et0and/wwwtom/compare/v1.79.1...v1.79.2) (2026-03-07)

### Bug Fixes

- **web:** fix reactivity ([1c9c89e](https://github.com/et0and/wwwtom/commit/1c9c89e0eacd97484c457865881e9c0c7536d886))

## [1.79.1](https://github.com/et0and/wwwtom/compare/v1.79.0...v1.79.1) (2026-03-07)

### Bug Fixes

- haptics ([c96a0bf](https://github.com/et0and/wwwtom/commit/c96a0bff9e60e8d4deedd540c01c0428b32c875e))

# [1.79.0](https://github.com/et0and/wwwtom/compare/v1.78.0...v1.79.0) (2026-03-06)

### Features

- **web, packages:** add haptics for mobile ([936d764](https://github.com/et0and/wwwtom/commit/936d764a2ce05195c52a2c48fd10efa0e02a8698))

# [1.78.0](https://github.com/et0and/wwwtom/compare/v1.77.0...v1.78.0) (2026-03-02)

### Bug Fixes

- **ui:** bad story ([68df05d](https://github.com/et0and/wwwtom/commit/68df05da80eb9c0e0172a2201ad406bd2658fd05))

### Features

- **storybook:** init sb ([ca6a439](https://github.com/et0and/wwwtom/commit/ca6a439c51675a9154a37bae56b9a97f7d6b2673))

# [1.77.0](https://github.com/et0and/wwwtom/compare/v1.76.2...v1.77.0) (2026-03-02)

### Features

- **docs:** init docs site for address API ([d357d07](https://github.com/et0and/wwwtom/commit/d357d07426713269d0b14abc7afb99d9fe283a88))

## [1.76.2](https://github.com/et0and/wwwtom/compare/v1.76.1...v1.76.2) (2026-02-24)

### Bug Fixes

- delete review workflow ([c312f70](https://github.com/et0and/wwwtom/commit/c312f70dc517e63b97baf641660c9bde486f67c6))

## [1.76.1](https://github.com/et0and/wwwtom/compare/v1.76.0...v1.76.1) (2026-02-22)

### Bug Fixes

- bad model ([52025c3](https://github.com/et0and/wwwtom/commit/52025c3f231e583623be9be3caa6439c80ce3677))
- ensure reviewbot can write ([941f666](https://github.com/et0and/wwwtom/commit/941f6669a1c99f4d60a9ba94fb2c4c9146a70de5))

# [1.76.0](https://github.com/et0and/wwwtom/compare/v1.75.2...v1.76.0) (2026-02-13)

### Features

- **web, cms:** darkmode ([380e9d8](https://github.com/et0and/wwwtom/commit/380e9d83399c38906f7f9813b76391e1088f4943))

## [1.75.2](https://github.com/et0and/wwwtom/compare/v1.75.1...v1.75.2) (2026-02-12)

### Bug Fixes

- huh ([ab118d4](https://github.com/et0and/wwwtom/commit/ab118d4e497400423b5d0107635f46a63b3bf268))

## [1.75.1](https://github.com/et0and/wwwtom/compare/v1.75.0...v1.75.1) (2026-02-12)

### Bug Fixes

- **cms:** wrong name ([da56f4c](https://github.com/et0and/wwwtom/commit/da56f4c6ea7787949476b53b4e6de3c3a99faaf8))

# [1.75.0](https://github.com/et0and/wwwtom/compare/v1.74.0...v1.75.0) (2026-02-12)

### Bug Fixes

- rem turbo gen for now ([96e5dc8](https://github.com/et0and/wwwtom/commit/96e5dc80f93da974025f702b6db69ed12c0c661c))

### Features

- **gh:** add manual prompt action ([0aadb54](https://github.com/et0and/wwwtom/commit/0aadb548a4a8c7a682c33ebd03c418be26db7828))

# [1.74.0](https://github.com/et0and/wwwtom/compare/v1.73.1...v1.74.0) (2026-02-11)

### Bug Fixes

- **cms:** payload cloud ref not needed ([5ee9cba](https://github.com/et0and/wwwtom/commit/5ee9cbac86677f70062bfccb3485003ba5d2fc70))
- **cms:** releases ([c2287f1](https://github.com/et0and/wwwtom/commit/c2287f18d97b3c3d7a62461dc2fc974a0a08ee83))
- names ([d7e3271](https://github.com/et0and/wwwtom/commit/d7e3271b7a7d885e4835940b6ddb31c11253b19e))
- **web:** snaps ([c5621a1](https://github.com/et0and/wwwtom/commit/c5621a1b289353931d53b3b0416c45b1eeb73a41))

### Features

- **cms:** migrate payload to workers ([005a6f4](https://github.com/et0and/wwwtom/commit/005a6f45c44b8d28b259649bb7e46101fb1f8e65))
- **turbo:** add some generators, fix cms build ([4b6af41](https://github.com/et0and/wwwtom/commit/4b6af4171eafbbb7583788c19d54e9a6fc308437))

## [1.73.1](https://github.com/et0and/wwwtom/compare/v1.73.0...v1.73.1) (2026-02-03)

### Bug Fixes

- GLM ([e4caea5](https://github.com/et0and/wwwtom/commit/e4caea5362a6db8b81b10c0d71c12bc9a81b435f))

# [1.73.0](https://github.com/et0and/wwwtom/compare/v1.72.0...v1.73.0) (2026-02-01)

### Features

- add motion to arena client preview ([6f17fdf](https://github.com/et0and/wwwtom/commit/6f17fdfd311a624782de5417db7657af06b20d50))

# [1.72.0](https://github.com/et0and/wwwtom/compare/v1.71.3...v1.72.0) (2026-02-01)

### Features

- **packages, api:** refactor api routes, structure cf env type, add telegram tests ([0a8c5da](https://github.com/et0and/wwwtom/commit/0a8c5dae53021a4a627c5bc824021e80f71c57a0))

## [1.71.3](https://github.com/et0and/wwwtom/compare/v1.71.2...v1.71.3) (2026-01-24)

### Bug Fixes

- **cms:** rem lockfile ([3c93bb9](https://github.com/et0and/wwwtom/commit/3c93bb92fea710ede0f5ac6c3938c5568d48380c))

## [1.71.2](https://github.com/et0and/wwwtom/compare/v1.71.1...v1.71.2) (2026-01-24)

### Bug Fixes

- debug runtime layer ([b5ed56f](https://github.com/et0and/wwwtom/commit/b5ed56fe99d30f5e09cadbec1d544d9e046dc99c))

## [1.71.1](https://github.com/et0and/wwwtom/compare/v1.71.0...v1.71.1) (2026-01-24)

### Bug Fixes

- **web:** SSR shenanigans ([80fd937](https://github.com/et0and/wwwtom/commit/80fd937b1305acb0482c22549475358a1c70d0aa))

# [1.71.0](https://github.com/et0and/wwwtom/compare/v1.70.0...v1.71.0) (2026-01-24)

### Features

- **api, web, packages:** big effect clean up ([00a7438](https://github.com/et0and/wwwtom/commit/00a7438cba20030c1c0ec8ebdf53be9876bb03f3))

# [1.70.0](https://github.com/et0and/wwwtom/compare/v1.69.2...v1.70.0) (2026-01-20)

### Features

- **web, packages:** structured logs ([873d14c](https://github.com/et0and/wwwtom/commit/873d14c93dba6de4bb851bef732d7d47e33f7702))

## [1.69.2](https://github.com/et0and/wwwtom/compare/v1.69.1...v1.69.2) (2026-01-20)

### Bug Fixes

- **web:** side effects not needed ([1d2f5d8](https://github.com/et0and/wwwtom/commit/1d2f5d8d3545b4f9b8c09b62c5352646bcd1e1e5))

## [1.69.1](https://github.com/et0and/wwwtom/compare/v1.69.0...v1.69.1) (2026-01-18)

### Bug Fixes

- rem precommit ([a9973b8](https://github.com/et0and/wwwtom/commit/a9973b8c3a48d2ee1482ec0b0fa41c945a580b1b))

# [1.69.0](https://github.com/et0and/wwwtom/compare/v1.68.0...v1.69.0) (2026-01-18)

### Features

- **web, api, packages:** init err alerting basic ([77e06be](https://github.com/et0and/wwwtom/commit/77e06bef8f4800897a941c004c0bea95881c8a5a))

# [1.68.0](https://github.com/et0and/wwwtom/compare/v1.67.5...v1.68.0) (2026-01-18)

### Features

- reviewer agent ([f76bbf5](https://github.com/et0and/wwwtom/commit/f76bbf5a80d53e3bc2d1743fd63a14be0a1559e0))

## [1.67.5](https://github.com/et0and/wwwtom/compare/v1.67.4...v1.67.5) (2026-01-17)

### Bug Fixes

- spring clean ([79841fa](https://github.com/et0and/wwwtom/commit/79841fa8eb9c862ab8eb24591eb9a97897b7dc39))

## [1.67.4](https://github.com/et0and/wwwtom/compare/v1.67.3...v1.67.4) (2026-01-17)

### Bug Fixes

- **api, web, packages:** big clean up, constants for http nums ([031b574](https://github.com/et0and/wwwtom/commit/031b574d4949b7b994c91b17ee494c4c1ddf3603))
- lock ([9683700](https://github.com/et0and/wwwtom/commit/9683700f72542b669232666c5b654a1780d753c2))

## [1.67.3](https://github.com/et0and/wwwtom/compare/v1.67.2...v1.67.3) (2026-01-17)

### Bug Fixes

- rem pulumi ([ba1332a](https://github.com/et0and/wwwtom/commit/ba1332a84cf541ad2f2f21f6d95873794814f8ca))

## [1.67.2](https://github.com/et0and/wwwtom/compare/v1.67.1...v1.67.2) (2026-01-17)

### Bug Fixes

- precommit ([7f5b15e](https://github.com/et0and/wwwtom/commit/7f5b15efcd2d5c56bfa1b441f8529924aab1949b))
- precommit ([52ea3d1](https://github.com/et0and/wwwtom/commit/52ea3d1082aa4fb8ed88d17bb0889a30b286437c))
- precommit ([778ac21](https://github.com/et0and/wwwtom/commit/778ac2106160d0ffb348ed17891b691f81079f73))

## [1.67.1](https://github.com/et0and/wwwtom/compare/v1.67.0...v1.67.1) (2026-01-17)

### Bug Fixes

- **web:** no need to pass extra width args ([e98d96d](https://github.com/et0and/wwwtom/commit/e98d96d6acf012d58f3ddc55659e10fe4659cfbc))

# [1.67.0](https://github.com/et0and/wwwtom/compare/v1.66.0...v1.67.0) (2026-01-17)

### Features

- **web, packages:** cdn ([70d057a](https://github.com/et0and/wwwtom/commit/70d057a03d1ba090a3519d5d39e023714dd0cd49))

# [1.66.0](https://github.com/et0and/wwwtom/compare/v1.65.0...v1.66.0) (2026-01-16)

### Features

- pre commit, snap ([f36d71e](https://github.com/et0and/wwwtom/commit/f36d71e307f9d3f375bec83145f960f0a9959826))

# [1.65.0](https://github.com/et0and/wwwtom/compare/v1.64.6...v1.65.0) (2026-01-16)

### Features

- **infra:** create pulumi infra ([c0d8130](https://github.com/et0and/wwwtom/commit/c0d8130cba88d270d2e096910e584854ad41c68d))

## [1.64.6](https://github.com/et0and/wwwtom/compare/v1.64.5...v1.64.6) (2026-01-16)

### Bug Fixes

- **web:** update snapshot ([1d1a8a4](https://github.com/et0and/wwwtom/commit/1d1a8a4bbdb9f27fbeb828918cff45f53fa16651))

## [1.64.5](https://github.com/et0and/wwwtom/compare/v1.64.4...v1.64.5) (2026-01-16)

### Bug Fixes

- **web:** skiplink id ([2de1ee0](https://github.com/et0and/wwwtom/commit/2de1ee0c9465b5e5566b21e111cfa9fdf479c031))

## [1.64.4](https://github.com/et0and/wwwtom/compare/v1.64.3...v1.64.4) (2026-01-16)

### Bug Fixes

- **api:** type errors ([06f7828](https://github.com/et0and/wwwtom/commit/06f78284af0cb935d1313b69f4b26742a13f347d))

## [1.64.3](https://github.com/et0and/wwwtom/compare/v1.64.2...v1.64.3) (2026-01-15)

### Bug Fixes

- **web:** broken reactivity ([c50d3b4](https://github.com/et0and/wwwtom/commit/c50d3b400803751513e7c762444dcd43b8587b2d))

## [1.64.2](https://github.com/et0and/wwwtom/compare/v1.64.1...v1.64.2) (2026-01-14)

### Bug Fixes

- **web:** track post page params as dep ([b5942d3](https://github.com/et0and/wwwtom/commit/b5942d3b806073124bf4a7058eed20440af3979e))

## [1.64.1](https://github.com/et0and/wwwtom/compare/v1.64.0...v1.64.1) (2026-01-12)

### Bug Fixes

- spelling ([9aeb456](https://github.com/et0and/wwwtom/commit/9aeb4562eaecd5ddf27d03150bf604d522bf052f))

# [1.64.0](https://github.com/et0and/wwwtom/compare/v1.63.0...v1.64.0) (2026-01-11)

### Features

- **web:** add payload response caching ([9e51a45](https://github.com/et0and/wwwtom/commit/9e51a45a88d24bdb33e6265cbc918d31d0c3e3cd))

# [1.63.0](https://github.com/et0and/wwwtom/compare/v1.62.0...v1.63.0) (2026-01-11)

### Bug Fixes

- **cms:** no tests ([8ffc813](https://github.com/et0and/wwwtom/commit/8ffc8139ad7b3094e48dbdee4c5d0726192ce26e))
- **cms:** rem tests ([6d214df](https://github.com/et0and/wwwtom/commit/6d214df0512388b8c46fc5d713d8ce81fc115f62))
- **cms:** rem unneeded actions ([9201c6f](https://github.com/et0and/wwwtom/commit/9201c6f6804a53e14edc084de1ce5ad0e85c3fc1))
- **web:** lockfile ([571be93](https://github.com/et0and/wwwtom/commit/571be9383ebadec6603dcee73b533fbfd6eabd8d))

### Features

- add wagtail to turbo parallel ([0c518f1](https://github.com/et0and/wwwtom/commit/0c518f1d70bba8c9d4db188a421c261309a8d701))
- **cms:** rem wagtail, migrate payload ([49d38db](https://github.com/et0and/wwwtom/commit/49d38db4cd46e28d3a7f6fc313c4fb4940229d4a))

# [1.62.0](https://github.com/et0and/wwwtom/compare/v1.61.0...v1.62.0) (2026-01-10)

### Features

- **apps:** test wagtail cms ([34ebabf](https://github.com/et0and/wwwtom/commit/34ebabfd3b29c65fa3fab2956b7ea17a7507fba6))

# [1.61.0](https://github.com/et0and/wwwtom/compare/v1.60.0...v1.61.0) (2026-01-10)

### Features

- **web:** add posthog ([7e18614](https://github.com/et0and/wwwtom/commit/7e18614cd3b75d5b127f48d5680886ee9dcd7e24))

# [1.60.0](https://github.com/et0and/wwwtom/compare/v1.59.0...v1.60.0) (2026-01-10)

### Features

- **web:** add ms validate ([15590ff](https://github.com/et0and/wwwtom/commit/15590fffe8af2e1505ff8bca7e25ca4fe3d428df))

# [1.59.0](https://github.com/et0and/wwwtom/compare/v1.58.1...v1.59.0) (2026-01-10)

### Features

- **web:** seo improvements, add sitemap, json-ld, canonical urls ([1e1a31d](https://github.com/et0and/wwwtom/commit/1e1a31d609b28adb66ee966cae628426c5a3c433))

## [1.58.1](https://github.com/et0and/wwwtom/compare/v1.58.0...v1.58.1) (2026-01-10)

### Bug Fixes

- account for free products ([dadd339](https://github.com/et0and/wwwtom/commit/dadd339bf3d91378510cf0451ae57a017cf12151))

# [1.58.0](https://github.com/et0and/wwwtom/compare/v1.57.1...v1.58.0) (2026-01-10)

### Features

- big checkout w polar ([4cc950d](https://github.com/et0and/wwwtom/commit/4cc950d4843b289867e66bc413f53eb16c837250))

## [1.57.1](https://github.com/et0and/wwwtom/compare/v1.57.0...v1.57.1) (2026-01-08)

### Bug Fixes

- **api:** prod domain for favicon ([d9531c5](https://github.com/et0and/wwwtom/commit/d9531c5dda4a4d0370c2b55429ab16e0eb3bf95a))

# [1.57.0](https://github.com/et0and/wwwtom/compare/v1.56.0...v1.57.0) (2026-01-08)

### Bug Fixes

- forgot dep ([94fa48e](https://github.com/et0and/wwwtom/commit/94fa48ef96d1719d13613e54846855b9b8415406))

### Features

- begin scaffolding checkout support with polar ([ff74d61](https://github.com/et0and/wwwtom/commit/ff74d61c68e349a15eba0d1faac5c839d547e8cf))

# [1.56.0](https://github.com/et0and/wwwtom/compare/v1.55.1...v1.56.0) (2026-01-07)

### Features

- add favicons ([a916541](https://github.com/et0and/wwwtom/commit/a9165411e95d77e56f3ea0aaad5998bb29777432))
- favicon ([9bdc723](https://github.com/et0and/wwwtom/commit/9bdc723f66fff03fffe4a3cb0f34efe47d73f05f))

## [1.55.1](https://github.com/et0and/wwwtom/compare/v1.55.0...v1.55.1) (2026-01-07)

### Bug Fixes

- og image route mistake ([da6a700](https://github.com/et0and/wwwtom/commit/da6a700a17fc44b66fcaaf84e8dc1aa31f668746))

# [1.55.0](https://github.com/et0and/wwwtom/compare/v1.54.1...v1.55.0) (2026-01-07)

### Features

- migrate og image service to mono ([3951eb2](https://github.com/et0and/wwwtom/commit/3951eb2d5bb398c27c1db36c8d0f2bcd589e06c4))

## [1.54.1](https://github.com/et0and/wwwtom/compare/v1.54.0...v1.54.1) (2026-01-07)

### Bug Fixes

- type errors ([69c823f](https://github.com/et0and/wwwtom/commit/69c823f479d5ba507a3f78509e5b80e97ad35f18))

# [1.54.0](https://github.com/et0and/wwwtom/compare/v1.53.0...v1.54.0) (2026-01-06)

### Features

- init scalar ui ([93c4fee](https://github.com/et0and/wwwtom/commit/93c4feed2a968bf57822b41d7fe7aabf81c58921))

# [1.53.0](https://github.com/et0and/wwwtom/compare/v1.52.2...v1.53.0) (2026-01-06)

### Features

- add hono app ([a77bc1e](https://github.com/et0and/wwwtom/commit/a77bc1e60bf75c3f60a019214cd3db94063308db))

## [1.52.2](https://github.com/et0and/wwwtom/compare/v1.52.1...v1.52.2) (2026-01-06)

### Bug Fixes

- rem old ref ([871fbf5](https://github.com/et0and/wwwtom/commit/871fbf580d00363d1bc8a6a0d88b0a13a1ccfc86))

## [1.52.1](https://github.com/et0and/wwwtom/compare/v1.52.0...v1.52.1) (2026-01-06)

### Bug Fixes

- fix de tests ([8e72fd4](https://github.com/et0and/wwwtom/commit/8e72fd46647d7a0598ae16e9617b421758caee30))

# [1.52.0](https://github.com/et0and/wwwtom/compare/v1.51.1...v1.52.0) (2026-01-06)

### Bug Fixes

- releases for monorepo ([a72128a](https://github.com/et0and/wwwtom/commit/a72128a8321408fe1c8faee122f4bf770f1bd02c))

### Features

- init turborepo ([064f407](https://github.com/et0and/wwwtom/commit/064f407e0e51ce2b9d7d1650054d9ed90412cb52))

## [1.51.1](https://github.com/et0and/wwwtom/compare/v1.51.0...v1.51.1) (2026-01-03)

### Bug Fixes

- update snapshots ([81f8eaa](https://github.com/et0and/wwwtom/commit/81f8eaa6befd4f2e7139328ef7c0bf1513bc1069))

# [1.51.0](https://github.com/et0and/wwwtom/compare/v1.50.2...v1.51.0) (2026-01-03)

### Bug Fixes

- feed content, search components ([15cd35d](https://github.com/et0and/wwwtom/commit/15cd35d2c35a137f3b9818a56f6a43a3c23f1e35))
- fix tests, release ([fe1a751](https://github.com/et0and/wwwtom/commit/fe1a751dd2f7471bf80ac79fd55696697ab0c4e2))
- rem old search action ([fab9403](https://github.com/et0and/wwwtom/commit/fab9403c4353693b590f11ccef5c889b0b82c8d1))

### Features

- add oxfmt ([22c5537](https://github.com/et0and/wwwtom/commit/22c55371f878437ca7618dcffa7437743d17ef59))

## [1.50.2](https://github.com/et0and/wwwtom/compare/v1.50.1...v1.50.2) (2025-12-30)

### Bug Fixes

- **rss:** use consistent non-www domain URLs to resolve SSL certificate issues ([f643a93](https://github.com/et0and/wwwtom/commit/f643a9315397cd3c8d3983fbd352cf7189c9a205))

## [1.50.1](https://github.com/et0and/wwwtom/compare/v1.50.0...v1.50.1) (2025-12-22)

### Bug Fixes

- fix tests, use redacted for handling secrets ([9723b65](https://github.com/et0and/wwwtom/commit/9723b65ad3c849b7a9d9d742a331d8cfb23ba702))

# [1.50.0](https://github.com/et0and/wwwtom/compare/v1.49.0...v1.50.0) (2025-12-21)

### Features

- big ahh clean up ([a644751](https://github.com/et0and/wwwtom/commit/a644751b91b453bbe813a3bbb01ae121d894c819))

# [1.49.0](https://github.com/et0and/wwwtom/compare/v1.48.2...v1.49.0) (2025-12-21)

### Features

- payload schemas ([a2a4858](https://github.com/et0and/wwwtom/commit/a2a4858f075d45a49d67c82697ea355adc3349d0))

## [1.48.2](https://github.com/et0and/wwwtom/compare/v1.48.1...v1.48.2) (2025-12-21)

### Bug Fixes

- use kysely queries ([7f4166e](https://github.com/et0and/wwwtom/commit/7f4166e8a53b8977b10d18f4f4eff2fe43aafc4e))

## [1.48.1](https://github.com/et0and/wwwtom/compare/v1.48.0...v1.48.1) (2025-12-21)

### Bug Fixes

- hyperdrive connection, use kysely ([96db5ee](https://github.com/et0and/wwwtom/commit/96db5eeb69388643343336e5a1a9d5cb0a803f86))

# [1.48.0](https://github.com/et0and/wwwtom/compare/v1.47.0...v1.48.0) (2025-12-21)

### Bug Fixes

- just use types ([f5e0c2b](https://github.com/et0and/wwwtom/commit/f5e0c2b04b7981e57f12b9be7b0c4866b46f3a53))

### Features

- add hyperdrive ([69f3af5](https://github.com/et0and/wwwtom/commit/69f3af550048ad08d1019c8fea0ff027f1b2b2e9))

# [1.47.0](https://github.com/et0and/wwwtom/compare/v1.46.0...v1.47.0) (2025-12-21)

### Features

- add fedi guestbook ([f994d60](https://github.com/et0and/wwwtom/commit/f994d60ebf9c8874ee62a61ed0246fbb6b0c1693))

# [1.46.0](https://github.com/et0and/wwwtom/compare/v1.45.1...v1.46.0) (2025-12-21)

### Features

- big effect schemas ([1d0e40d](https://github.com/et0and/wwwtom/commit/1d0e40dd4b160baa7fa51045d7f8dd2ea6a86d6d))

## [1.45.1](https://github.com/et0and/wwwtom/compare/v1.45.0...v1.45.1) (2025-12-13)

### Bug Fixes

- camera roll width render ([1be18b4](https://github.com/et0and/wwwtom/commit/1be18b4ecbf95ad0daf44234f89624661862f8f3))

# [1.45.0](https://github.com/et0and/wwwtom/compare/v1.44.0...v1.45.0) (2025-12-12)

### Features

- refactor arena client, effect patterns, add oxc plugin, add camera roll component, add museum page ([b1c4836](https://github.com/et0and/wwwtom/commit/b1c48363c68b0b1514cb22304028f89c5f6937b4))

# [1.44.0](https://github.com/et0and/wwwtom/compare/v1.43.0...v1.44.0) (2025-12-07)

### Features

- type fixes, spinner, progress loading ([ab632e1](https://github.com/et0and/wwwtom/commit/ab632e188468475f0edafa4a45b616271a1215cb))

# [1.43.0](https://github.com/et0and/wwwtom/compare/v1.42.2...v1.43.0) (2025-12-01)

### Features

- **services:** add 24-hour caching for are.na API responses ([e2a0884](https://github.com/et0and/wwwtom/commit/e2a08846e1c17f4200dbe57292d1b00914ed1ea8))

## [1.42.2](https://github.com/et0and/wwwtom/compare/v1.42.1...v1.42.2) (2025-11-27)

### Bug Fixes

- index styling, worker type errors ([6b6512a](https://github.com/et0and/wwwtom/commit/6b6512aa336e703290bec092fe0fbdff435b87e1))

## [1.42.1](https://github.com/et0and/wwwtom/compare/v1.42.0...v1.42.1) (2025-11-27)

### Bug Fixes

- title in 404 page ([97c13b2](https://github.com/et0and/wwwtom/commit/97c13b292f104eee546bf5526056632d8efeca2f))

# [1.42.0](https://github.com/et0and/wwwtom/compare/v1.41.0...v1.42.0) (2025-11-27)

### Features

- hold work ([ea84de9](https://github.com/et0and/wwwtom/commit/ea84de9188416402910008d8e29a835f03473729))

# [1.41.0](https://github.com/et0and/wwwtom/compare/v1.40.0...v1.41.0) (2025-11-27)

### Features

- add kawara wwwork ([7998719](https://github.com/et0and/wwwtom/commit/7998719ea42f381116d868bd00928e81f1a04050))

# [1.40.0](https://github.com/et0and/wwwtom/compare/v1.39.2...v1.40.0) (2025-11-27)

### Features

- better formatting ([3ee33e4](https://github.com/et0and/wwwtom/commit/3ee33e477eb634939d487071dc16d9b70e51ac08))

## [1.39.2](https://github.com/et0and/wwwtom/compare/v1.39.1...v1.39.2) (2025-11-27)

### Bug Fixes

- arena content structure ([0f66341](https://github.com/et0and/wwwtom/commit/0f66341bfa3b95e17fe2e2b4e4ff99ef589dfdee))

## [1.39.1](https://github.com/et0and/wwwtom/compare/v1.39.0...v1.39.1) (2025-11-26)

### Bug Fixes

- rss feed ([a83d44c](https://github.com/et0and/wwwtom/commit/a83d44c04f9e147bf7f7c6d02f339b825c435e84))

# [1.39.0](https://github.com/et0and/wwwtom/compare/v1.38.0...v1.39.0) (2025-11-26)

### Features

- more effect migration, stricter types ([b43be07](https://github.com/et0and/wwwtom/commit/b43be079dc0a28a8e96b6d2d33f011f1a03e10e0))

# [1.38.0](https://github.com/et0and/wwwtom/compare/v1.37.0...v1.38.0) (2025-11-24)

### Features

- add arena frontend client ([6c462cc](https://github.com/et0and/wwwtom/commit/6c462cc0df5ad5436a69d3e9c137a9870306e7c0))

# [1.37.0](https://github.com/et0and/wwwtom/compare/v1.36.0...v1.37.0) (2025-11-23)

### Features

- begin the great effect migration ([7d53e71](https://github.com/et0and/wwwtom/commit/7d53e715966e621ecaa8ae1b298b0ea89c0ef0de))
- tsx for about page ([38586a4](https://github.com/et0and/wwwtom/commit/38586a4d3d8e154d9ab8b7e66fd0082d5c5b378f))

# [1.36.0](https://github.com/et0and/wwwtom/compare/v1.35.0...v1.36.0) (2025-11-21)

### Features

- arena user integration test, fix other integration tests ([68c70d5](https://github.com/et0and/wwwtom/commit/68c70d5daf6a7c462ee486fbaeeb519b4685a54b))

# [1.35.0](https://github.com/et0and/wwwtom/compare/v1.34.0...v1.35.0) (2025-11-21)

### Features

- create integration tests for arena service ([571afde](https://github.com/et0and/wwwtom/commit/571afde71df22aceb137a28abfed56b71fcb4af5))

# [1.34.0](https://github.com/et0and/wwwtom/compare/v1.33.3...v1.34.0) (2025-11-20)

### Features

- **svc:** scaffold arena service ([d4f3d3e](https://github.com/et0and/wwwtom/commit/d4f3d3e8d0d15859c242c7c2cf328eb6c6bc9638))

## [1.33.3](https://github.com/et0and/wwwtom/compare/v1.33.2...v1.33.3) (2025-11-20)

### Bug Fixes

- bad path ([46ad2ec](https://github.com/et0and/wwwtom/commit/46ad2ec73e8e21d5f237faa15cf8062c998c4dc9))

## [1.33.2](https://github.com/et0and/wwwtom/compare/v1.33.1...v1.33.2) (2025-11-20)

### Bug Fixes

- update bombardier installation to use latest version ([4b590a4](https://github.com/et0and/wwwtom/commit/4b590a4139e8568b99a0f1c14b06b47f8ca038fa))

## [1.33.1](https://github.com/et0and/wwwtom/compare/v1.33.0...v1.33.1) (2025-11-20)

### Bug Fixes

- bad version ([7973f87](https://github.com/et0and/wwwtom/commit/7973f870908f6f2c10112144c2499805a25d318b))

# [1.33.0](https://github.com/et0and/wwwtom/compare/v1.32.0...v1.33.0) (2025-11-20)

### Features

- **ci:** use bombardier ([27e53cc](https://github.com/et0and/wwwtom/commit/27e53cc4807e54831c4e0a32d3949a57e0fd88f5))

# [1.32.0](https://github.com/et0and/wwwtom/compare/v1.31.0...v1.32.0) (2025-11-20)

### Features

- **routes:** improve search handling ([175e03c](https://github.com/et0and/wwwtom/commit/175e03c68c853e4145783c602e062943faccc7d5))

# [1.31.0](https://github.com/et0and/wwwtom/compare/v1.30.0...v1.31.0) (2025-11-20)

### Features

- **routes:** improve og image route error handling ([e26ea82](https://github.com/et0and/wwwtom/commit/e26ea825df0b66bcb9ab13a897a40cc9d5a491a4))

# [1.30.0](https://github.com/et0and/wwwtom/compare/v1.29.1...v1.30.0) (2025-11-20)

### Features

- **libs, routes:** more patterns and docs ([654ef80](https://github.com/et0and/wwwtom/commit/654ef80b75976e829ac991d984de3e0576ad29a2))

## [1.29.1](https://github.com/et0and/wwwtom/compare/v1.29.0...v1.29.1) (2025-11-20)

### Bug Fixes

- type error ([73a6d3c](https://github.com/et0and/wwwtom/commit/73a6d3c6b35e36d69846420a5a5c92ee2c418d44))

# [1.29.0](https://github.com/et0and/wwwtom/compare/v1.28.1...v1.29.0) (2025-11-20)

### Features

- **refactor:** lib structure ([f86dd70](https://github.com/et0and/wwwtom/commit/f86dd70be8edd70c67f6309f96a762be78088977))

## [1.28.1](https://github.com/et0and/wwwtom/compare/v1.28.0...v1.28.1) (2025-11-20)

### Bug Fixes

- rem redundant package ([e621563](https://github.com/et0and/wwwtom/commit/e621563d2b96432b8699c616c199676756bfe953))

# [1.28.0](https://github.com/et0and/wwwtom/compare/v1.27.0...v1.28.0) (2025-11-20)

### Features

- add oxc parser for prettier ([3b08305](https://github.com/et0and/wwwtom/commit/3b08305595d760626dfa1df8e7e879734c9bea11))

# [1.27.0](https://github.com/et0and/wwwtom/compare/v1.26.2...v1.27.0) (2025-11-20)

### Features

- **lib:** add neverthrow, better err handling for payload, update docs ([03a31b3](https://github.com/et0and/wwwtom/commit/03a31b39d02f2514fa7bcd8208639b3de7f36a04))

## [1.26.2](https://github.com/et0and/wwwtom/compare/v1.26.1...v1.26.2) (2025-11-20)

### Bug Fixes

- update .gitignore ([e440e69](https://github.com/et0and/wwwtom/commit/e440e692a9171a447779c5d3d21c4e80ceba0caf))

## [1.26.1](https://github.com/et0and/wwwtom/compare/v1.26.0...v1.26.1) (2025-11-20)

### Bug Fixes

- **lib:** type error ([370c4a9](https://github.com/et0and/wwwtom/commit/370c4a97c978c4d76f504c5f169baed3f1619cba))

# [1.26.0](https://github.com/et0and/wwwtom/compare/v1.25.0...v1.26.0) (2025-11-18)

### Bug Fixes

- rss description of posts ([9e00450](https://github.com/et0and/wwwtom/commit/9e004508804fbd6ce6499d1b92257f6bf24d86cc))

### Features

- add updated bun lockfile ([917db85](https://github.com/et0and/wwwtom/commit/917db85f0fe765d21ddcffd524d8ba47fdfd9cf2))

# [1.25.0](https://github.com/et0and/wwwtom/compare/v1.24.0...v1.25.0) (2025-11-18)

### Features

- update agent guidelines ([216f962](https://github.com/et0and/wwwtom/commit/216f96220c230dc16bf071c1313eec66594c24cd))

# [1.24.0](https://github.com/et0and/wwwtom/compare/v1.23.4...v1.24.0) (2025-11-06)

### Bug Fixes

- no random linting needed in a release workflow lol ([12a0463](https://github.com/et0and/wwwtom/commit/12a0463467671236ea33c92c638e4b95ea6f3e52))
- release ([32881bf](https://github.com/et0and/wwwtom/commit/32881bf9630620cb3ad9ec673a70ab5908b53358))
- revert ([70cc402](https://github.com/et0and/wwwtom/commit/70cc4020514827ff0e1e637170589bcab6323ee7))
- yaml bleh ([86801c8](https://github.com/et0and/wwwtom/commit/86801c8ea5a1b04ede8f77fa904b96c58fc3ef75))

### Features

- add agents file, pr template, fix version api route ([d8427c4](https://github.com/et0and/wwwtom/commit/d8427c4c182d2ad5b45615d053477d9fd2da54e7))

## [1.23.4](https://github.com/et0and/wwwtom/compare/v1.23.3...v1.23.4) (2025-11-06)

### Bug Fixes

- spelling mistake ([904ca13](https://github.com/et0and/wwwtom/commit/904ca13eb684f8ebee03f9bd94a59dfda6f596e8))

## [1.23.3](https://github.com/et0and/wwwtom/compare/v1.23.2...v1.23.3) (2025-11-02)

### Bug Fixes

- srht dev branch ([1d620bf](https://github.com/et0and/wwwtom/commit/1d620bf8db43cb5bb14883b0ed10bce36228d877))

## [1.23.2](https://github.com/et0and/wwwtom/compare/v1.23.1...v1.23.2) (2025-11-02)

### Bug Fixes

- no lfs for srht support ([da82785](https://github.com/et0and/wwwtom/commit/da8278507499b74e1c811dc075a7dbf19c73a585))

## [1.23.1](https://github.com/et0and/wwwtom/compare/v1.23.0...v1.23.1) (2025-11-02)

### Bug Fixes

- tests ([f207413](https://github.com/et0and/wwwtom/commit/f2074130e78bcc8199ab48d82fac6aec2c0f164e))

# [1.23.0](https://github.com/et0and/wwwtom/compare/v1.22.0...v1.23.0) (2025-11-02)

### Bug Fixes

- remove unnecessary cache strat ([fb8d287](https://github.com/et0and/wwwtom/commit/fb8d28726668b9225b9870d51c7311416dc7f43a))

### Features

- add srht action ([ef12188](https://github.com/et0and/wwwtom/commit/ef12188233528b5c0a3fd0c083f340a17abb4cc0))

# [1.22.0](https://github.com/et0and/wwwtom/compare/v1.21.1...v1.22.0) (2025-10-31)

### Features

- mobile menu ([8299d27](https://github.com/et0and/wwwtom/commit/8299d27bc22cd1c587225484b6bbe01f816b6205))

## [1.21.1](https://github.com/et0and/wwwtom/compare/v1.21.0...v1.21.1) (2025-10-31)

### Bug Fixes

- spelling ([cd0564f](https://github.com/et0and/wwwtom/commit/cd0564ff222593563cc18ce85777469548163157))

# [1.21.0](https://github.com/et0and/wwwtom/compare/v1.20.4...v1.21.0) (2025-10-31)

### Features

- orama search ([903054e](https://github.com/et0and/wwwtom/commit/903054e6f51037083ac015983aa805a8065a8760))

## [1.20.4](https://github.com/et0and/wwwtom/compare/v1.20.3...v1.20.4) (2025-10-30)

### Bug Fixes

- docs clean up ([0e44a33](https://github.com/et0and/wwwtom/commit/0e44a33f86c6684c4b4343783a693ca979040f5d))

## [1.20.3](https://github.com/et0and/wwwtom/compare/v1.20.2...v1.20.3) (2025-10-30)

### Bug Fixes

- types for payload, caching strat, fix desc meta ([64e772c](https://github.com/et0and/wwwtom/commit/64e772cfce9871055b6a54f4fb9ba8a9ad728f9f))

## [1.20.2](https://github.com/et0and/wwwtom/compare/v1.20.1...v1.20.2) (2025-10-24)

### Bug Fixes

- hyperdrive ([a4f7754](https://github.com/et0and/wwwtom/commit/a4f77543a4157212d21f52876fdc2ff55c068d17))

## [1.20.1](https://github.com/et0and/wwwtom/compare/v1.20.0...v1.20.1) (2025-10-24)

### Bug Fixes

- preload works ([95890c6](https://github.com/et0and/wwwtom/commit/95890c6dd3a7785c3674426cf55b1665e2049afe))

# [1.20.0](https://github.com/et0and/wwwtom/compare/v1.19.1...v1.20.0) (2025-10-24)

### Features

- nuke strapi ([10bcf68](https://github.com/et0and/wwwtom/commit/10bcf68ff0bcaf5ab5a7b738c136c37422ade79f))

## [1.19.1](https://github.com/et0and/wwwtom/compare/v1.19.0...v1.19.1) (2025-10-24)

### Bug Fixes

- date not needed for work posts ([0d3bec7](https://github.com/et0and/wwwtom/commit/0d3bec747838488d3268637f588d98104d8233e3))

# [1.19.0](https://github.com/et0and/wwwtom/compare/v1.18.7...v1.19.0) (2025-10-24)

### Features

- add payload cms ([1a19884](https://github.com/et0and/wwwtom/commit/1a19884ced047b8093ddd5c1d105dee5b8ce3855))

## [1.18.7](https://github.com/et0and/wwwtom/compare/v1.18.6...v1.18.7) (2025-10-24)

### Bug Fixes

- fix about page link, add spinner fallback to slug pages ([dc8cb0c](https://github.com/et0and/wwwtom/commit/dc8cb0ce450a6194f54a5f4d3b6759286e884d42))

## [1.18.6](https://github.com/et0and/wwwtom/compare/v1.18.5...v1.18.6) (2025-10-24)

### Bug Fixes

- simplify when condition ([abd73f4](https://github.com/et0and/wwwtom/commit/abd73f4003fa284e335254de8bc462f0c8351a39))

## [1.18.5](https://github.com/et0and/wwwtom/compare/v1.18.4...v1.18.5) (2025-10-24)

### Bug Fixes

- handle undefined data in posts page to prevent TypeError ([f72aebe](https://github.com/et0and/wwwtom/commit/f72aebe55893cbd054b5d59784c99aea93f3e16b))

## [1.18.4](https://github.com/et0and/wwwtom/compare/v1.18.3...v1.18.4) (2025-10-24)

### Bug Fixes

- bad pagination? ([cb7974f](https://github.com/et0and/wwwtom/commit/cb7974fe8f2fc70ac2804c853421a6e64eaae0b0))

## [1.18.3](https://github.com/et0and/wwwtom/compare/v1.18.2...v1.18.3) (2025-10-24)

### Bug Fixes

- cleanup, add snapshot tests, css clean ([4131b7b](https://github.com/et0and/wwwtom/commit/4131b7b46a2180b417facc2c9b356bcdfcbf97b0))

## [1.18.2](https://github.com/et0and/wwwtom/compare/v1.18.1...v1.18.2) (2025-10-24)

### Bug Fixes

- sizing on mobile ([590a37d](https://github.com/et0and/wwwtom/commit/590a37d388cabf75c5e0ed65f19064f906364840))

## [1.18.1](https://github.com/et0and/wwwtom/compare/v1.18.0...v1.18.1) (2025-10-24)

### Bug Fixes

- **strapi, components:** type error in strapi lib, vec lib ts port ([4a9cf1d](https://github.com/et0and/wwwtom/commit/4a9cf1d5111b7a99952d67e2dc9a09e1a9ebaae5))

# [1.18.0](https://github.com/et0and/wwwtom/compare/v1.17.0...v1.18.0) (2025-10-23)

### Features

- add ascii animation ([bfe2cd6](https://github.com/et0and/wwwtom/commit/bfe2cd631097623d17a953a7ebf1f99902000a64))

# [1.17.0](https://github.com/et0and/wwwtom/compare/v1.16.5...v1.17.0) (2025-10-14)

### Features

- pagination to posts ([4366c6a](https://github.com/et0and/wwwtom/commit/4366c6ac109527cf40d05dd18648b3378c90c4f2))

## [1.16.5](https://github.com/et0and/wwwtom/compare/v1.16.4...v1.16.5) (2025-10-14)

### Bug Fixes

- title metadata ([ad33e36](https://github.com/et0and/wwwtom/commit/ad33e36aa0917505a2713a2728ddab4457128d31))

## [1.16.4](https://github.com/et0and/wwwtom/compare/v1.16.3...v1.16.4) (2025-10-14)

### Bug Fixes

- metadata during ssr ([f542cbe](https://github.com/et0and/wwwtom/commit/f542cbe97b5bfb4050435f11dcec39ad627ae253))

## [1.16.3](https://github.com/et0and/wwwtom/compare/v1.16.2...v1.16.3) (2025-10-14)

### Bug Fixes

- make OG image URLs absolute for social media crawlers ([3d63ab5](https://github.com/et0and/wwwtom/commit/3d63ab510c2e23eaf85ac95a4e44d8a9fa239e37))

## [1.16.2](https://github.com/et0and/wwwtom/compare/v1.16.1...v1.16.2) (2025-10-13)

### Bug Fixes

- no wasm, separate og image service ([385ecc5](https://github.com/et0and/wwwtom/commit/385ecc5d4a0ff60fcc34fac5e9ec535e1a9e222e))

## [1.16.1](https://github.com/et0and/wwwtom/compare/v1.16.0...v1.16.1) (2025-10-12)

### Bug Fixes

- workers gotchas ([17dd8b4](https://github.com/et0and/wwwtom/commit/17dd8b4fa91bb55e313bb8de8cd019ec27a11a70))

# [1.16.0](https://github.com/et0and/wwwtom/compare/v1.15.1...v1.16.0) (2025-10-12)

### Bug Fixes

- exclude resvg wasm from vite op ([dd24177](https://github.com/et0and/wwwtom/commit/dd24177d46366fd5ac7ac9c5e8d72076589ba0aa))
- forgot to install satori oops ([d0c2315](https://github.com/et0and/wwwtom/commit/d0c2315637c62a2177df5b7227d6377179e0202c))
- rollup is a pain ([d97c5a9](https://github.com/et0and/wwwtom/commit/d97c5a9864ff55aa322aee6a883a23b057bf8d9c))

### Features

- og image gen ([04e2613](https://github.com/et0and/wwwtom/commit/04e26133d18d321f521cec6ad4bfab915854fa9d))

## [1.15.1](https://github.com/et0and/wwwtom/compare/v1.15.0...v1.15.1) (2025-10-12)

### Bug Fixes

- svgs not handled by image transform ([2186449](https://github.com/et0and/wwwtom/commit/2186449ea3548a425e635f498a40e03fd47b989a))

# [1.15.0](https://github.com/et0and/wwwtom/compare/v1.14.0...v1.15.0) (2025-10-12)

### Features

- add favicon ([7205fe4](https://github.com/et0and/wwwtom/commit/7205fe46875dc2daff3cffaa6143d9cee5303381))

# [1.14.0](https://github.com/et0and/wwwtom/compare/v1.13.1...v1.14.0) (2025-10-12)

### Features

- **mdx:** remove static mdx files, prefer cms load content, fallback spinner ([802f808](https://github.com/et0and/wwwtom/commit/802f80881501ca05175a4f78540e88c590a1a1ec))

## [1.13.1](https://github.com/et0and/wwwtom/compare/v1.13.0...v1.13.1) (2025-10-12)

### Bug Fixes

- **posts:** dates ([2a489d8](https://github.com/et0and/wwwtom/commit/2a489d8ab8746bae1282d4d391060cf371e50292))

# [1.13.0](https://github.com/et0and/wwwtom/compare/v1.12.0...v1.13.0) (2025-10-12)

### Features

- **work, posts:** support Strapi cms ([44d4b71](https://github.com/et0and/wwwtom/commit/44d4b716058b76d1f50cea4c8493e000ac542023))

# [1.12.0](https://github.com/et0and/wwwtom/compare/v1.11.1...v1.12.0) (2025-10-11)

### Features

- image api route, wasm compression ([5a72435](https://github.com/et0and/wwwtom/commit/5a72435d97e3f0dd03708ffc0b8dd634ef74c116))

## [1.11.1](https://github.com/et0and/wwwtom/compare/v1.11.0...v1.11.1) (2025-10-11)

### Bug Fixes

- **posts:** bad image ref ([384916c](https://github.com/et0and/wwwtom/commit/384916ccf8dee47454f10086fb440a15c339de21))

# [1.11.0](https://github.com/et0and/wwwtom/compare/v1.10.1...v1.11.0) (2025-10-11)

### Features

- wrangler and workers ([f033596](https://github.com/et0and/wwwtom/commit/f0335968726f783649a55ea2d138bb06ad30cb99))

## [1.10.1](https://github.com/et0and/wwwtom/compare/v1.10.0...v1.10.1) (2025-09-23)

### Bug Fixes

- **infra:** sst cost savings ([62b981b](https://github.com/et0and/wwwtom/commit/62b981b20fa0b5ea5d689b79724e0a54b34ade7b))

# [1.10.0](https://github.com/et0and/wwwtom/compare/v1.9.1...v1.10.0) (2025-09-19)

### Features

- **works:** add some images ([e1a0b4b](https://github.com/et0and/wwwtom/commit/e1a0b4b986c3013a05f3079c7c5df596171a400d))

## [1.9.1](https://github.com/et0and/wwwtom/compare/v1.9.0...v1.9.1) (2025-09-19)

### Bug Fixes

- deploy regions ([a178e87](https://github.com/et0and/wwwtom/commit/a178e872bda4cff16b83cde886b8884af69c0c64))

# [1.9.0](https://github.com/et0and/wwwtom/compare/v1.8.1...v1.9.0) (2025-09-19)

### Bug Fixes

- bad workflow envs ([7872990](https://github.com/et0and/wwwtom/commit/7872990b703a8fa79fe995eddb13bf65465c7344))
- pass git info in ci ([308b61d](https://github.com/et0and/wwwtom/commit/308b61da1d8dd806d690565c38eb46144f14c82b))

### Features

- **routes, services:** github api for version info, tidy up for public ([8fb4c08](https://github.com/et0and/wwwtom/commit/8fb4c08c21a4dbdd93c3e6e9d946193e648436a4))

## [1.8.2](https://github.com/et0and/wwwtom/compare/v1.8.1...v1.8.2) (2025-09-19)

### Bug Fixes

- bad workflow envs ([7872990](https://github.com/et0and/wwwtom/commit/7872990b703a8fa79fe995eddb13bf65465c7344))
- pass git info in ci ([308b61d](https://github.com/et0and/wwwtom/commit/308b61da1d8dd806d690565c38eb46144f14c82b))

## [1.8.1](https://github.com/et0and/wwwtom/compare/v1.8.0...v1.8.1) (2025-09-19)

### Bug Fixes

- **docker:** add git to alpine image ([f59c86f](https://github.com/et0and/wwwtom/commit/f59c86f05b48993c575fea4d23ef005fe1250a61))

# [1.8.0](https://github.com/et0and/wwwtom/compare/v1.7.4...v1.8.0) (2025-09-19)

### Features

- **about, work:** design improvements to footer, add version info and commit hash, work index structure ([e011ff8](https://github.com/et0and/wwwtom/commit/e011ff8ef464acb4eaf8134a68c3d371944d2540))

## [1.7.4](https://github.com/et0and/wwwtom/compare/v1.7.3...v1.7.4) (2025-09-16)

### Bug Fixes

- add dev env to deploy-dev.yml ([ed192f0](https://github.com/et0and/wwwtom/commit/ed192f06fdfc9602756e4bb6460bad26b9c28392))

## [1.7.3](https://github.com/et0and/wwwtom/compare/v1.7.2...v1.7.3) (2025-09-16)

### Bug Fixes

- **deploy:** Claude can be stupid huh ([466f9f0](https://github.com/et0and/wwwtom/commit/466f9f0a7e921cf561d9805a0b33988f1287cc35))

## [1.7.2](https://github.com/et0and/wwwtom/compare/v1.7.1...v1.7.2) (2025-09-16)

### Bug Fixes

- huh ([a9c368e](https://github.com/et0and/wwwtom/commit/a9c368e5150f4984fdb726759e171ce9171a3c9c))

## [1.7.1](https://github.com/et0and/wwwtom/compare/v1.7.0...v1.7.1) (2025-09-16)

### Bug Fixes

- env vars ([127e8e4](https://github.com/et0and/wwwtom/commit/127e8e42cc680a6682c3539e87b22b255d4b76b2))

# [1.7.0](https://github.com/et0and/wwwtom/compare/v1.6.0...v1.7.0) (2025-09-16)

### Features

- **ci:** add deployment workflow ([a43328e](https://github.com/et0and/wwwtom/commit/a43328e35db1073916030b48fe129c7b7b8cf59c))

# [1.6.0](https://github.com/et0and/wwwtom/compare/v1.5.3...v1.6.0) (2025-09-16)

### Features

- **components:** add basic vitest scaffold ([a0b11af](https://github.com/et0and/wwwtom/commit/a0b11aff26a9fd6a2a9a20ec83a094fb6280f350))

## [1.5.3](https://github.com/et0and/wwwtom/compare/v1.5.2...v1.5.3) (2025-09-16)

### Bug Fixes

- hmmm ([19ee4e8](https://github.com/et0and/wwwtom/commit/19ee4e86397adca918c37127a503570fd9327f62))

## [1.5.2](https://github.com/et0and/wwwtom/compare/v1.5.1...v1.5.2) (2025-09-16)

### Bug Fixes

- **ci:** forgot node vers here too ([3205a28](https://github.com/et0and/wwwtom/commit/3205a289f0385afe987068619673d70f1356715c))
- node and npm bad versions ([a2e712f](https://github.com/et0and/wwwtom/commit/a2e712ff3702825afa86992eff451f50c065532c))

## [1.5.1](https://github.com/et0and/wwwtom/compare/v1.5.0...v1.5.1) (2025-09-16)

### Bug Fixes

- update Dockerfile to use correct node image ([eb19aee](https://github.com/et0and/wwwtom/commit/eb19aee3d81275b602bd2b73ae8421221217cf1d))

# [1.5.0](https://github.com/et0and/wwwtom/compare/v1.4.0...v1.5.0) (2025-09-14)

### Bug Fixes

- **ci:** load test name bunged ([caf48a3](https://github.com/et0and/wwwtom/commit/caf48a387e55a78cdecc2a0c56615ed9d0875d3b))

### Features

- add oxc support to prettier ([7e0cec4](https://github.com/et0and/wwwtom/commit/7e0cec43ac02b75dddd256ac6ce9e54a7693aadb))
- loadtest in ci, precommit, nvm ([563726e](https://github.com/et0and/wwwtom/commit/563726e3b3186d1cb5326f292f3f0c7038d10852))

# [1.5.0](https://github.com/et0and/wwwtom/compare/v1.4.0...v1.5.0) (2025-09-14)

### Features

- add oxc support to prettier ([7e0cec4](https://github.com/et0and/wwwtom/commit/7e0cec43ac02b75dddd256ac6ce9e54a7693aadb))
- loadtest in ci, precommit, nvm ([563726e](https://github.com/et0and/wwwtom/commit/563726e3b3186d1cb5326f292f3f0c7038d10852))

# [1.5.0](https://github.com/et0and/wwwtom/compare/v1.4.0...v1.5.0) (2025-09-14)

### Features

- add oxc support to prettier ([7e0cec4](https://github.com/et0and/wwwtom/commit/7e0cec43ac02b75dddd256ac6ce9e54a7693aadb))
- loadtest in ci, precommit, nvm ([563726e](https://github.com/et0and/wwwtom/commit/563726e3b3186d1cb5326f292f3f0c7038d10852))

# [1.5.0](https://github.com/et0and/wwwtom/compare/v1.4.0...v1.5.0) (2025-09-14)

### Features

- add oxc support to prettier ([7e0cec4](https://github.com/et0and/wwwtom/commit/7e0cec43ac02b75dddd256ac6ce9e54a7693aadb))

# [1.4.0](https://github.com/et0and/wwwtom/compare/v1.3.0...v1.4.0) (2025-09-14)

### Bug Fixes

- **ci:** bad actions syntax for branch matching ([0600c9b](https://github.com/et0and/wwwtom/commit/0600c9b8c2076ad7afe95131aa3e9ebc2125e795))
- sst config, dockerfile, prettier, scaling rules ([18eb604](https://github.com/et0and/wwwtom/commit/18eb604b32fbc3cc66f5221af0b2a364c13cb0c0))
- sst config, dockerfile, prettier, scaling rules ([6b42a9d](https://github.com/et0and/wwwtom/commit/6b42a9d2248a56cb3f53a20c35d320ead9f94c33))
- **work:** add titles to posts ([493c5a8](https://github.com/et0and/wwwtom/commit/493c5a86bb47cb95c5cb19e885b7e0242ac49743))

### Features

- add agents file ([e671263](https://github.com/et0and/wwwtom/commit/e671263c867366c3fa6e7d322867e562e92d4061))
- add cloudflare dns support ([03a8520](https://github.com/et0and/wwwtom/commit/03a852025f48b2add9e3e3816686a3b94d966e8a))
- configure dns ([c80f0a5](https://github.com/et0and/wwwtom/commit/c80f0a5e717ba0038f0a26d59a112c148135079a))
- huge mahi around content migration, pages first ([25fa02e](https://github.com/et0and/wwwtom/commit/25fa02e43f73003a1c5de57052e1f3dfed4f8a8f))
- init stages and domains for sst, release to srht ([d145d24](https://github.com/et0and/wwwtom/commit/d145d24ae1e374f1a8b94ae3e68ffc8227150b7b))
- sst config set up ([b35825c](https://github.com/et0and/wwwtom/commit/b35825c746c35fa1347789ae68fb6a34671c36b6))
- sst config set up ([9d4c6b3](https://github.com/et0and/wwwtom/commit/9d4c6b3b20d840e09b0d54aaf7e51b2ea7fdc882))
- updated release action, upgrade TLS connection in SST ([d4e113a](https://github.com/et0and/wwwtom/commit/d4e113a4d48cfd426dac59f84bdeba991b05f47c))

# [1.4.0](https://github.com/et0and/wwwtom/compare/v1.3.0...v1.4.0) (2025-09-14)

### Bug Fixes

- **ci:** bad actions syntax for branch matching ([0600c9b](https://github.com/et0and/wwwtom/commit/0600c9b8c2076ad7afe95131aa3e9ebc2125e795))
- sst config, dockerfile, prettier, scaling rules ([18eb604](https://github.com/et0and/wwwtom/commit/18eb604b32fbc3cc66f5221af0b2a364c13cb0c0))
- sst config, dockerfile, prettier, scaling rules ([6b42a9d](https://github.com/et0and/wwwtom/commit/6b42a9d2248a56cb3f53a20c35d320ead9f94c33))
- **work:** add titles to posts ([493c5a8](https://github.com/et0and/wwwtom/commit/493c5a86bb47cb95c5cb19e885b7e0242ac49743))

### Features

- add agents file ([e671263](https://github.com/et0and/wwwtom/commit/e671263c867366c3fa6e7d322867e562e92d4061))
- add cloudflare dns support ([03a8520](https://github.com/et0and/wwwtom/commit/03a852025f48b2add9e3e3816686a3b94d966e8a))
- configure dns ([c80f0a5](https://github.com/et0and/wwwtom/commit/c80f0a5e717ba0038f0a26d59a112c148135079a))
- huge mahi around content migration, pages first ([25fa02e](https://github.com/et0and/wwwtom/commit/25fa02e43f73003a1c5de57052e1f3dfed4f8a8f))
- init stages and domains for sst, release to srht ([d145d24](https://github.com/et0and/wwwtom/commit/d145d24ae1e374f1a8b94ae3e68ffc8227150b7b))
- sst config set up ([b35825c](https://github.com/et0and/wwwtom/commit/b35825c746c35fa1347789ae68fb6a34671c36b6))
- sst config set up ([9d4c6b3](https://github.com/et0and/wwwtom/commit/9d4c6b3b20d840e09b0d54aaf7e51b2ea7fdc882))
- updated release action, upgrade TLS connection in SST ([d4e113a](https://github.com/et0and/wwwtom/commit/d4e113a4d48cfd426dac59f84bdeba991b05f47c))

# [1.4.0](https://github.com/et0and/wwwtom/compare/v1.3.0...v1.4.0) (2025-09-08)

### Bug Fixes

- **ci:** bad actions syntax for branch matching ([0600c9b](https://github.com/et0and/wwwtom/commit/0600c9b8c2076ad7afe95131aa3e9ebc2125e795))
- sst config, dockerfile, prettier, scaling rules ([18eb604](https://github.com/et0and/wwwtom/commit/18eb604b32fbc3cc66f5221af0b2a364c13cb0c0))
- sst config, dockerfile, prettier, scaling rules ([6b42a9d](https://github.com/et0and/wwwtom/commit/6b42a9d2248a56cb3f53a20c35d320ead9f94c33))

### Features

- add agents file ([e671263](https://github.com/et0and/wwwtom/commit/e671263c867366c3fa6e7d322867e562e92d4061))
- add cloudflare dns support ([03a8520](https://github.com/et0and/wwwtom/commit/03a852025f48b2add9e3e3816686a3b94d966e8a))
- configure dns ([c80f0a5](https://github.com/et0and/wwwtom/commit/c80f0a5e717ba0038f0a26d59a112c148135079a))
- huge mahi around content migration, pages first ([25fa02e](https://github.com/et0and/wwwtom/commit/25fa02e43f73003a1c5de57052e1f3dfed4f8a8f))
- init stages and domains for sst, release to srht ([d145d24](https://github.com/et0and/wwwtom/commit/d145d24ae1e374f1a8b94ae3e68ffc8227150b7b))
- sst config set up ([b35825c](https://github.com/et0and/wwwtom/commit/b35825c746c35fa1347789ae68fb6a34671c36b6))
- sst config set up ([9d4c6b3](https://github.com/et0and/wwwtom/commit/9d4c6b3b20d840e09b0d54aaf7e51b2ea7fdc882))
- updated release action, upgrade TLS connection in SST ([d4e113a](https://github.com/et0and/wwwtom/commit/d4e113a4d48cfd426dac59f84bdeba991b05f47c))

# [1.5.0](https://github.com/et0and/wwwtom/compare/v1.4.0...v1.5.0) (2025-09-07)

### Features

- sst config set up ([7766ccf](https://github.com/et0and/wwwtom/commit/7766ccf76c1a0275984c5d25c9199bc1182a1986))

# [1.4.0](https://github.com/et0and/wwwtom/compare/v1.3.0...v1.4.0) (2025-09-07)

### Bug Fixes

- add back gh action for now ([ee3d41d](https://github.com/et0and/wwwtom/commit/ee3d41d8ed89601e868c905155d3fd744f89b351))
- add proper formatter and writer ([8e9020e](https://github.com/et0and/wwwtom/commit/8e9020e31955bfaf5958fba06b22d4e4c3fee7b8))
- ci pipeline ([b59e6dd](https://github.com/et0and/wwwtom/commit/b59e6dd384ea929269981fb8d35815c4866bacd3))
- rem sst, formatting ([09f006e](https://github.com/et0and/wwwtom/commit/09f006e05df8429ef7173a0343a3e92345e9979e))
- spelling mistake in formatting action ([76b6677](https://github.com/et0and/wwwtom/commit/76b6677110d032ad6d17ed0483229ca7096c6fbc))

* sst config, dockerfile, prettier, scaling rules ([3022d5a](https://github.com/et0and/wwwtom/commit/3022d5af48653e06e6e5d17e57f77f7ba7668871))

- sst config, dockerfile, prettier, scaling rules ([3022d5a](https://github.com/et0and/wwwtom/commit/3022d5af48653e06e6e5d17e57f77f7ba7668871))

### Features

- add mdx support, type safety script gen, begin migration ([df4e69a](https://github.com/et0and/wwwtom/commit/df4e69a48f42875a19442bf843a4a21d9be2a372))
- **ci:** use circleci docker images ([4db94cf](https://github.com/et0and/wwwtom/commit/4db94cfd2a3ff100e96854146cdcad2086f7247d))
- **components, routes:** cosmetic changes to port styling ([d2e555f](https://github.com/et0and/wwwtom/commit/d2e555fa265efcd4b49c86e970206ec430c8e005))
- init solid start ([ad6afad](https://github.com/et0and/wwwtom/commit/ad6afadb32087830da34a76fc7e3877619acb15a))
- init sst ([3f0feb3](https://github.com/et0and/wwwtom/commit/3f0feb31c142cde34b222b0eadd2c0a0d18eea7d))
- migrate to circleci ([885fb45](https://github.com/et0and/wwwtom/commit/885fb45b8f689d70805909a63fb3ec64ae45fdb0))
- release, ci, scripts, formatting set up ([701fd0a](https://github.com/et0and/wwwtom/commit/701fd0a569a198d408995dc842180c0ec6f55c19))
- sst infra ([0c0f7cc](https://github.com/et0and/wwwtom/commit/0c0f7ccc93b6b4c29f641e2ef56b7819ebed6062))
- use prettier instead of biome ([1697bf3](https://github.com/et0and/wwwtom/commit/1697bf39f022b67de136c1fa2d969128df73a70d))

- add agents file ([806ba0a](https://github.com/et0and/wwwtom/commit/806ba0ae5b361e50b8debee0df62594b21af13b6))

# [1.3.0](https://github.com/et0and/wwwtom/compare/v1.2.0...v1.3.0) (2025-09-07)

### Bug Fixes

- add back gh action for now ([ee3d41d](https://github.com/et0and/wwwtom/commit/ee3d41d8ed89601e868c905155d3fd744f89b351))
- add proper formatter and writer ([8e9020e](https://github.com/et0and/wwwtom/commit/8e9020e31955bfaf5958fba06b22d4e4c3fee7b8))
- ci pipeline ([b59e6dd](https://github.com/et0and/wwwtom/commit/b59e6dd384ea929269981fb8d35815c4866bacd3))
- rem sst, formatting ([09f006e](https://github.com/et0and/wwwtom/commit/09f006e05df8429ef7173a0343a3e92345e9979e))
- spelling mistake in formatting action ([76b6677](https://github.com/et0and/wwwtom/commit/76b6677110d032ad6d17ed0483229ca7096c6fbc))

### Features

- add mdx support, type safety script gen, begin migration ([df4e69a](https://github.com/et0and/wwwtom/commit/df4e69a48f42875a19442bf843a4a21d9be2a372))
- **ci:** use circleci docker images ([4db94cf](https://github.com/et0and/wwwtom/commit/4db94cfd2a3ff100e96854146cdcad2086f7247d))
- **components, routes:** cosmetic changes to port styling ([d2e555f](https://github.com/et0and/wwwtom/commit/d2e555fa265efcd4b49c86e970206ec430c8e005))
- init solid start ([ad6afad](https://github.com/et0and/wwwtom/commit/ad6afadb32087830da34a76fc7e3877619acb15a))
- init sst ([3f0feb3](https://github.com/et0and/wwwtom/commit/3f0feb31c142cde34b222b0eadd2c0a0d18eea7d))
- migrate to circleci ([885fb45](https://github.com/et0and/wwwtom/commit/885fb45b8f689d70805909a63fb3ec64ae45fdb0))
- release, ci, scripts, formatting set up ([701fd0a](https://github.com/et0and/wwwtom/commit/701fd0a569a198d408995dc842180c0ec6f55c19))
- sst infra ([0c0f7cc](https://github.com/et0and/wwwtom/commit/0c0f7ccc93b6b4c29f641e2ef56b7819ebed6062))
- use prettier instead of biome ([1697bf3](https://github.com/et0and/wwwtom/commit/1697bf39f022b67de136c1fa2d969128df73a70d))

# [1.2.0](https://github.com/et0and/wwwtom/compare/v1.1.0...v1.2.0) (2025-08-29)

### Features

- init sst ([86e5459](https://github.com/et0and/wwwtom/commit/86e545997d7637c86f1cab02e94102b1b8c78e6c))

# [1.1.0](https://github.com/et0and/wwwtom/compare/v1.0.0...v1.1.0) (2025-08-29)

### Bug Fixes

- add proper formatter and writer ([8393fb2](https://github.com/et0and/wwwtom/commit/8393fb247dd75fcf2037e3beaf5e009b695f1f15))

### Features

- **components, routes:** cosmetic changes to port styling ([96bd6d4](https://github.com/et0and/wwwtom/commit/96bd6d4ee71d59109744f43678d5d25547d5f598))

# 1.0.0 (2025-08-29)

### Features

- init solid start ([c48ad47](https://github.com/et0and/wwwtom/commit/c48ad476d679341cc9cc09986acfa480d056f150))
- release, ci, scripts, formatting set up ([51d7453](https://github.com/et0and/wwwtom/commit/51d74530025942dda6fa17c2236b4e650af5a4fd))
