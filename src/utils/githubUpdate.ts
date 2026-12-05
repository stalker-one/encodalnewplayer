import { UpdateCheckResult } from '../types/media';

export const APP_VERSION_NAME = '1.0.1';
export const APP_BUILD_NUMBER = 1;

function extractBuildNumber(tag: string): number | null {
  const nums = tag.match(/\d+/g);
  if (!nums || nums.length === 0) return null;
  if (nums.length >= 3) return Number(nums[2]);
  return Number(nums[nums.length - 1]);
}

export async function checkLatestRelease(repoSlug: string): Promise<UpdateCheckResult> {
  const cleaned = repoSlug.trim().replace(/^https?:\/\/github\.com\//i, '').replace(/\/+$/, '');
  if (!cleaned.includes('/')) {
    return {
      status: 'error',
      currentVersion: `v${APP_VERSION_NAME} (Build ${APP_BUILD_NUMBER})`,
      message: 'Enter a valid GitHub repository in owner/repo format.',
    };
  }

  try {
    const res = await fetch(`https://api.github.com/repos/${cleaned}/releases/latest`, {
      headers: { Accept: 'application/vnd.github+json' },
    });
    if (!res.ok) {
      return {
        status: 'error',
        currentVersion: `v${APP_VERSION_NAME} (Build ${APP_BUILD_NUMBER})`,
        message:
          res.status === 404
            ? `No published releases found for ${cleaned}.`
            : `GitHub returned HTTP ${res.status}.`,
      };
    }
    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      body?: string;
      name?: string;
    };
    const tag = data.tag_name || data.name || 'unknown';
    const remoteBuild = extractBuildNumber(tag);
    const isNewer = remoteBuild !== null && remoteBuild > APP_BUILD_NUMBER;

    return {
      status: isNewer ? 'update_available' : 'up_to_date',
      currentVersion: `v${APP_VERSION_NAME} (Build ${APP_BUILD_NUMBER})`,
      latestVersion: tag,
      releaseUrl: data.html_url,
      releaseNotes: data.body,
      message: isNewer
        ? `Update available: ${tag} (current: v${APP_VERSION_NAME})`
        : `You are up to date on v${APP_VERSION_NAME} (latest: ${tag}).`,
    };
  } catch (err) {
    return {
      status: 'error',
      currentVersion: `v${APP_VERSION_NAME} (Build ${APP_BUILD_NUMBER})`,
      message: err instanceof Error ? err.message : 'Network error checking GitHub releases.',
    };
  }
}
