package app.declutter;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
public interface FileRepo extends JpaRepository<FileEntry,Long>{ List<FileEntry> findByScanIdAndTrashedFalse(Long scanId); }
