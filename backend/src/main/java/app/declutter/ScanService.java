package app.declutter;
import java.awt.Desktop;
import java.io.IOException;
import java.nio.file.*;
import java.nio.file.attribute.BasicFileAttributes;
import java.security.*;
import java.util.*;
import org.slf4j.*;
import org.springframework.stereotype.Service;

@Service
public class ScanService {
 static final int MAX=20000;
 private static final Logger log=LoggerFactory.getLogger(ScanService.class);
 private final ScanRepo scans; private final FileRepo files;
 ScanService(ScanRepo s,FileRepo f){scans=s;files=f;}

 boolean blocked(Path p){
  Path cwd=Path.of("").toAbsolutePath();
  Path appDir=cwd.endsWith("backend")?cwd.getParent():cwd;
  if(p.startsWith(appDir)) return true;
  for(Path part:p) if(Set.of("windows","program files","program files (x86)","programdata","appdata","$recycle.bin","system volume information",".git","node_modules").contains(part.toString().toLowerCase())) return true;
  return false;
 }
 public Scan start(String folder) throws IOException {
  if(folder==null||folder.isBlank()) throw new IllegalArgumentException("Enter a folder path");
  Path p=Path.of(folder);
  if(!p.isAbsolute()||!Files.isDirectory(p)) throw new IllegalArgumentException("Enter the full path of an existing folder");
  Path root=p.toRealPath();
  if(root.getNameCount()==0||blocked(root)) throw new IllegalArgumentException("Drive roots, system folders and the app folder cannot be scanned");
  Scan s=new Scan(); s.root=root.toString(); Scan saved=scans.save(s);
  Thread.ofVirtual().start(()->run(saved,root));
  return saved;
 }
 private void run(Scan s,Path root){
  try{
   List<FileEntry> found=new ArrayList<>();
   Files.walkFileTree(root,new SimpleFileVisitor<Path>(){
    public FileVisitResult preVisitDirectory(Path d,BasicFileAttributes a){
     return !d.equals(root)&&(a.isOther()||blocked(d))?FileVisitResult.SKIP_SUBTREE:FileVisitResult.CONTINUE; }
    public FileVisitResult visitFile(Path f,BasicFileAttributes a){
     if(!a.isRegularFile()) return FileVisitResult.CONTINUE;
     FileEntry e=new FileEntry(); e.scanId=s.id; e.path=f.toString(); e.name=f.getFileName().toString();
     int dot=e.name.lastIndexOf('.'); e.extension=dot>0?e.name.substring(dot+1).toLowerCase():"none";
     e.size=a.size(); e.created=a.creationTime().toInstant(); e.modified=a.lastModifiedTime().toInstant();
     found.add(e); s.fileCount++; s.totalBytes+=e.size;
     if(found.size()%200==0) scans.save(s);
     return found.size()<MAX?FileVisitResult.CONTINUE:FileVisitResult.TERMINATE; }
    public FileVisitResult visitFileFailed(Path f,IOException x){ s.skipped++; return FileVisitResult.CONTINUE; }
    public FileVisitResult postVisitDirectory(Path d,IOException x){ if(x!=null)s.skipped++; return FileVisitResult.CONTINUE; }
   });
   s.status="HASHING"; scans.save(s);
   Map<Long,Integer> sizes=new HashMap<>();
   found.forEach(e->sizes.merge(e.size,1,Integer::sum));
   for(FileEntry e:found) if(e.size>0&&sizes.get(e.size)>1)
    try{e.hash=hash(Path.of(e.path));}catch(IOException x){s.skipped++;}
   files.saveAll(found);
   s.status=found.size()>=MAX?"TRUNCATED":"COMPLETE";
  }catch(Exception x){log.error("Scan failed",x); s.status="FAILED";}
  scans.save(s);
 }
 static String hash(Path p) throws IOException {
  try(var in=Files.newInputStream(p)){
   var md=MessageDigest.getInstance("SHA-256"); byte[] buf=new byte[65536]; int n;
   while((n=in.read(buf))>0) md.update(buf,0,n);
   return HexFormat.of().formatHex(md.digest());
  }catch(NoSuchAlgorithmException x){throw new IllegalStateException(x);}
 }
 public List<String> trash(Long scanId,List<Long> ids){
  if(ids==null||ids.isEmpty()||ids.size()>20) throw new IllegalArgumentException("Select 1 to 20 files");
  if(!Desktop.isDesktopSupported()||!Desktop.getDesktop().isSupported(Desktop.Action.MOVE_TO_TRASH))
   throw new IllegalArgumentException("Recycle Bin is unavailable. Nothing was deleted.");
  Path root=Path.of(scans.findById(scanId).orElseThrow().root);
  var all=files.findByScanIdAndTrashedFalse(scanId);
  for(var e:all) if(e.hash!=null&&ids.contains(e.id)&&all.stream().filter(o->e.hash.equals(o.hash)).allMatch(o->ids.contains(o.id)))
   throw new IllegalArgumentException("Keep at least one copy of "+e.name);
  List<String> results=new ArrayList<>();
  for(var e:all){
   if(!ids.contains(e.id)) continue;
   try{
    Path p=Path.of(e.path).toRealPath();
    if(!p.startsWith(root)||blocked(p)) throw new IOException("outside the allowed folder");
    if(Files.size(p)!=e.size||!Files.getLastModifiedTime(p).toInstant().toString().substring(0,19).equals(e.modified.toString().substring(0,19))) throw new IOException("changed since the scan");
    if(e.hash!=null){
     if(!e.hash.equals(hash(p))) throw new IOException("content changed");
     boolean copyLeft=all.stream().anyMatch(o->!ids.contains(o.id)&&e.hash.equals(o.hash)&&Files.exists(Path.of(o.path)));
     boolean hadCopy=all.stream().anyMatch(o->!o.id.equals(e.id)&&e.hash.equals(o.hash));
     if(hadCopy&&!copyLeft) throw new IOException("no other copy remains");
    }
    if(!Desktop.getDesktop().moveToTrash(p.toFile())) throw new IOException("Recycle Bin refused the file");
    e.trashed=true; files.save(e); log.info("Trashed {}",p); results.add("Moved to Recycle Bin: "+e.name);
   }catch(IOException x){log.warn("Skipped {}: {}",e.path,x.getMessage()); results.add("Skipped "+e.name+": "+x.getMessage());}
  }
  return results;
 }
}
