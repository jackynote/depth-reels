import { Config } from '@remotion/cli/config'; Config.setVideoImageFormat('jpeg'); Config.setOverwriteOutput(true); Config.setDelayRenderTimeoutInMilliseconds(120000);

// `npm run studio -- <project>` bundles only that project
import { webpack } from '@remotion/bundler';
const project = process.env.STUDIO_PROJECT;
if (project) Config.overrideWebpackConfig(c => {
  const only = new webpack.ContextReplacementPlugin(/[\\/]projects$/, new RegExp(`^\\./${project}/config\\.tsx$`));
  // the name is part of Remotion's cache key, so each project gets its own cache
  return { ...c, plugins: [...(c.plugins ?? []), Object.assign(only, { project })] };
});
