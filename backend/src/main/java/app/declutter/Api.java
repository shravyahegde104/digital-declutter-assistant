package app.declutter;
import java.io.IOException;
import java.util.*;
import org.springframework.data.domain.Sort;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;

@RestController @RequestMapping("/api") @CrossOrigin(origins="http://localhost:5173")
public class Api {
 record ScanRequest(String folder){} record TrashRequest(List<Long> ids){}
 private final ScanService service; private final ScanRepo scans; private final FileRepo files;
 Api(ScanService s,ScanRepo r,FileRepo f){service=s;scans=r;files=f;}
 @GetMapping("/scans") List<Scan> history(){return scans.findAll(Sort.by(Sort.Direction.DESC,"id"));}
 @PostMapping(value="/scans",consumes="application/json") Scan start(@RequestBody ScanRequest r) throws IOException {return service.start(r.folder());}
 @GetMapping("/scans/{id}/files") List<FileEntry> list(@PathVariable Long id){return files.findByScanIdAndTrashedFalse(id);}
 @PostMapping(value="/scans/{id}/trash",consumes="application/json") List<String> trash(@PathVariable Long id,@RequestBody TrashRequest r){return service.trash(id,r.ids());}
 @ExceptionHandler({IllegalArgumentException.class,IOException.class,NoSuchElementException.class})
 ResponseEntity<Map<String,String>> bad(Exception e){return ResponseEntity.badRequest().body(Map.of("message",String.valueOf(e.getMessage())));}
}
