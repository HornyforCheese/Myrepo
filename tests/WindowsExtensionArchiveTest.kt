import com.harbor.capstan.ExtensionArchive
import com.harbor.capstan.ExtensionFormatException
import java.io.File
import java.io.RandomAccessFile
import java.nio.file.Files
import java.util.zip.ZipEntry
import java.util.zip.ZipOutputStream

fun main() {
    val directory = Files.createTempDirectory("mutiny-extension-archive-test").toFile()
    try {
        val manifest = """{"name":"Fixture","pluginClassName":"fixture.Plugin","version":2}""".toByteArray()
        val dex = byteArrayOf(0x64, 0x65, 0x78, 0x0a, 0x30, 0x33, 0x35, 0)
        fun archive(name: String, vararg files: Pair<String, ByteArray>): File {
            val file = File(directory, "$name.cs3")
            ZipOutputStream(file.outputStream()).use { zip ->
                for ((entry, bytes) in files) {
                    zip.putNextEntry(ZipEntry(entry))
                    zip.write(bytes)
                    zip.closeEntry()
                }
            }
            return file
        }
        fun rejects(file: File, message: String) {
            val error = runCatching { ExtensionArchive.read(file) }.exceptionOrNull()
            check(error is ExtensionFormatException && error.message.orEmpty().contains(message)) {
                "Expected $message, got $error"
            }
        }

        val valid = archive("valid", "manifest.json" to manifest, "classes.dex" to dex)
        val parsed = ExtensionArchive.read(valid)
        check(parsed.manifest.entryClassName == "fixture.Plugin")
        check(parsed.manifest.version == 2)
        check(parsed.dexUnits.single().contentEquals(dex))
        rejects(archive("missing-manifest", "classes.dex" to dex), "no manifest.json")
        rejects(archive("missing-dex", "manifest.json" to manifest), "no Dalvik unit")
        rejects(archive("bad-dex", "manifest.json" to manifest, "classes.dex" to ByteArray(8)), "invalid DEX header")
        rejects(archive("large-manifest", "manifest.json" to ByteArray(256 * 1024 + 1)), "invalid extension entry size")
        val tooLarge = File(directory, "too-large.cs3")
        RandomAccessFile(tooLarge, "rw").use { it.setLength(16L * 1024 * 1024 + 1) }
        rejects(tooLarge, "at most 16 MiB")
        println("CloudStream archive checks passed")
    } finally {
        directory.deleteRecursively()
    }
}
