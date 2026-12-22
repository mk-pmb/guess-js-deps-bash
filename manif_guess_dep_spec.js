'use strict';

const manif = process.env.MANIF;

// eslint-disable-next-line import/no-dynamic-require
const pkgMeta = require(manif);

const EX = {

  main() {
    let spec = EX.maybeExplicitInstallUrl();
    spec ||= pkgMeta.version;
    return spec;
  },


  maybeExplicitInstallUrl() {
    /* Some modules are not meant to be published to npm.
      We can still manage them as URL dependencies if their `package.json`
      gives a top-level field `npmInstallUrl`. */
    const instKey = 'npmInstallUrl';
    let iu = (pkgMeta[instKey] || '');
    if (!iu) { return; }
    const circumstance = 'default';
    iu = iu[circumstance];
    EX.mustBeNonEmptyString(iu, circumstance + ' URL when using ' + instKey);
    const repoKey = 'repository';
    if (iu.startsWith('repo:')) {
      let suffix = iu.slice(5);
      if (suffix && !suffix.startsWith('#')) {
        console.warn('W:', instKey + '.' + circumstance,
          "non-empty but doesn't start with #:", manif);
      }
      iu = pkgMeta[repoKey];
      if (iu && iu.url) {
        const commitish = (iu.commit || iu.ref || iu.branch);
        iu = iu.url;
        if ((!suffix) && commitish) { suffix = '#' + commitish; }
      }
      EX.mustBeNonEmptyString(iu, repoKey + ' URL when using ' + instKey);
      iu += suffix;
    }
    iu = EX.simplifyGitHubUrl(iu);
    return iu;
  },


  mustBeNonEmptyString(x, descr) {
    const t = x && typeof x;
    if (t === 'string') { return x; }
    throw new TypeError('Expected a non-empty string for ' + descr);
  },


  simplifyGitHubUrl(orig) {
    let url = orig;
    url = url.replace(/^git\+(?=\w+:)/, '');
    url = url.replace(/^git:/, 'https:');
    url = url.replace(/^(\w+:\/{0,2})git@/, '$1');

    const [urlWithoutHash] = url.split('#');
    if (!urlWithoutHash.includes(':')) { return 'github:' + url; } /*
      GitHub shorthand 'user/repo' */

    const baseUrl = 'https://github.com/';
    if (!url.startsWith(baseUrl)) { return orig; }
    url = url.slice(baseUrl.length);
    const sanePathPart = /^((?!\.)[A-Za-z0-9_\-\.]+)(?:\/+|(?=#)|$)/;

    // Path part #1: Assume user.
    let m = sanePathPart.exec(url);
    if (!m) { return orig; }
    const ghUser = m[1];
    url = url.slice(m[0].length);

    // Path part #1: Assume repo.
    m = sanePathPart.exec(url);
    if (!m) { return orig; }
    const ghRepo = m[1].replace(/\.git$/, '');
    url = url.slice(m[0].length);
    url = 'github:' + ghUser + '/' + ghRepo + url;
    return url;
  },


};

try { console.log(EX.main() || ''); } catch (e) { console.error(String(e)); }
