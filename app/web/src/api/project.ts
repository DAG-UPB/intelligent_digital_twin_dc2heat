/** Project files: everything built on a dataset (site, graphs, P&ID plant, equations, models) as one JSON. */
import { getJson, isPublic, postJson } from "./http";
import type { Site } from "./site";

/** Save the project state into the data folder (status/<dc>/<dc>-project-<time>.json); every save is a new file.
 * `site`: the Site map's unsaved edits, into the file as its site.json (the data center's own is not changed).
 * In the public demo the same file is downloaded instead (`downloaded`): nothing is stored on its server. */
export async function saveProject(datasetId: string, site?: Site): Promise<{ path: string; files: number; downloaded?: boolean }> {
  if (!(await isPublic())) return postJson(`/api/datasets/${datasetId}/project/save`, site ? { site } : {}, "Failed to save the project");
  const project = await getJson<{ files: Record<string, unknown> }>(`/api/datasets/${datasetId}/project`, "Failed to save the project");
  if (site) project.files["site.json"] = { text: JSON.stringify(site, null, 2) };
  const name = `${datasetId}-project-${new Date().toISOString().slice(0, 19).replace(/[:T]/g, "-")}.json`;
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(project)], { type: "application/json" }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  return { path: name, files: Object.keys(project.files).length, downloaded: true };
}

/** Replace the dataset's project files with a saved project; the current ones are backed up. */
export const openProject = (datasetId: string, project: unknown) =>
  postJson<{ files: number; backup: string }>(`/api/datasets/${datasetId}/project`, project, "Failed to open the project");
