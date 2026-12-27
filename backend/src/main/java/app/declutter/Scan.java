package app.declutter;
import jakarta.persistence.*;
import java.time.Instant;
@Entity
public class Scan {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 @Column(length=1000) public String root;
 public Instant startedAt=Instant.now();
 public String status="RUNNING";
 public long fileCount, totalBytes, skipped;
}
