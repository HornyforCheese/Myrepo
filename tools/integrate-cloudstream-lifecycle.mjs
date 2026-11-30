import fs from 'node:fs';
import path from 'node:path';
/** Interfaces aligned with recloudstream/cloudstream e8331f5d067547868a2aa6af966ba39c0918b2f3.
 * Upstream BasePlugin.kt supplies the filename alias and unload lifecycle contract.
 * Keep the desktop provider ledger: Android global registries cannot be transplanted wholesale.
 */
export function integrateCloudstreamLifecycle(root) {
  const changes=[];
  function patch(relative,marker,before,after){
    const file=path.join(root,relative),text=fs.readFileSync(file,'utf8').replace(/\r\n/g,'\n');
    if(text.includes(marker))return;
    if(text.split(before).length!==2)throw Error(`CloudStream lifecycle anchor changed: ${relative}`);
    changes.push([file,text.replace(before,after)]);
  }
  patch('android-extension-compat/src/api/BasePlugin.kt','var filename: String?', '    open fun load() {}',`    // CloudStream upstream plugin lifecycle and JVM property accessors.
    var filename: String? = null

    @Deprecated("Renamed to filename")
    var __filename: String?
        get() = filename
        set(value) { filename = value }

    @Throws(Throwable::class)
    open fun beforeUnload() {}

    open fun load() {}`);
  patch('android-extension-compat/src/host/ExtensionLoader.kt','plugin.filename = file.absolutePath','            register(plugin)','            plugin.filename = file.absolutePath\n            register(plugin)');
  patch('android-extension-compat/src/api/PluginManager.kt','plugin?.beforeUnload()', '        open.remove(absolutePath)', `        val plugin = open.remove(absolutePath)?.get()
        try {
            plugin?.beforeUnload()
        } catch (t: Throwable) {
            Log.w(TAG, "plugin unload lifecycle failed: " + t.javaClass.simpleName)
        }`);
  for(const [file,text] of changes)fs.writeFileSync(file,text);
  console.log(`Integrated CloudStream upstream lifecycle contracts (${changes.length} files).`);
}
