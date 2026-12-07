-- Run ONCE against the same MySQL database used in .env (DB_NAME).
-- Back up the database before running. Preserves the existing radio_shows.host field.
USE radio_station_db;

CREATE TABLE IF NOT EXISTS hosts (
  host_id INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  role VARCHAR(120) NOT NULL DEFAULT 'Waveform Radio host',
  bio TEXT NOT NULL,
  image_url VARCHAR(2048) NULL,
  created_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6),
  updated_at DATETIME(6) NOT NULL DEFAULT CURRENT_TIMESTAMP(6) ON UPDATE CURRENT_TIMESTAMP(6),
  UNIQUE KEY uq_hosts_name (name)
) ENGINE=InnoDB;

-- Populate profiles from names already stored in radio_shows.
INSERT INTO hosts (name, role, bio)
SELECT DISTINCT TRIM(host), 'Waveform Radio host', ''
FROM radio_shows
WHERE TRIM(host) <> ''
ON DUPLICATE KEY UPDATE host_id = host_id;

-- Preserve the three original demonstration biographies when those names exist.
UPDATE hosts SET role = 'Morning & weekend host',
 bio = 'Brings local stories and a lively mix of music to the station.'
WHERE name = 'Jordan Lee' AND role = 'Waveform Radio host' AND bio = '';
UPDATE hosts SET role = 'Midday host',
 bio = 'Curates upbeat playlists and takes listener requests.'
WHERE name = 'Taylor Morgan' AND role = 'Waveform Radio host' AND bio = '';
UPDATE hosts SET role = 'Evening host',
 bio = 'Features independent artists and interviews.'
WHERE name = 'Casey Rivera' AND role = 'Waveform Radio host' AND bio = '';

-- Add the relation if it does not already exist (MySQL 8; rerunnable).
SET @add_column = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE radio_shows ADD COLUMN host_id INT UNSIGNED NULL',
    'SELECT ''host_id already exists''')
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'radio_shows' AND COLUMN_NAME = 'host_id'
);
PREPARE stmt FROM @add_column; EXECUTE stmt; DEALLOCATE PREPARE stmt;

UPDATE radio_shows s INNER JOIN hosts h ON h.name = TRIM(s.host)
SET s.host_id = h.host_id
WHERE s.host_id IS NULL;

SET @add_index = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE radio_shows ADD INDEX idx_radio_shows_host_id (host_id)',
    'SELECT ''host index already exists''')
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'radio_shows' AND INDEX_NAME = 'idx_radio_shows_host_id'
);
PREPARE stmt FROM @add_index; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @add_fk = (
  SELECT IF(COUNT(*) = 0,
    'ALTER TABLE radio_shows ADD CONSTRAINT fk_radio_shows_host FOREIGN KEY (host_id) REFERENCES hosts(host_id) ON DELETE RESTRICT',
    'SELECT ''host foreign key already exists''')
  FROM information_schema.TABLE_CONSTRAINTS
  WHERE CONSTRAINT_SCHEMA = DATABASE() AND TABLE_NAME = 'radio_shows' AND CONSTRAINT_NAME = 'fk_radio_shows_host'
);
PREPARE stmt FROM @add_fk; EXECUTE stmt; DEALLOCATE PREPARE stmt;

-- Run as a MySQL administrator; adapt user/host to the service account in .env.
GRANT SELECT, INSERT, UPDATE, DELETE ON radio_station_db.hosts TO 'radio_app'@'127.0.0.1';

SELECT host_id, name, role FROM hosts ORDER BY name;
SELECT COUNT(*) AS unlinked_shows FROM radio_shows WHERE host_id IS NULL;
