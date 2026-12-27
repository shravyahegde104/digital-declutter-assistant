package app.declutter;
import jakarta.persistence.*;
import java.time.Instant;
@Entity @Table(indexes={@Index(columnList="scanId"),@Index(columnList="hash")})
public class FileEntry {
 @Id @GeneratedValue(strategy=GenerationType.IDENTITY) public Long id;
 public Long scanId;
 public String name, extension, hash;
 @Column(length=2000) public String path;
 public long size;
 public Instant created, modified;
 public boolean trashed;
}
