-- Admin audit log: one row for every change an admin makes.
-- No foreign keys on purpose: the record must survive if the admin or the
-- player is deleted later, so the names are copied into the row.
CREATE TABLE admin_audit_log (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    admin_id       BIGINT,
    admin_username VARCHAR(50)  NOT NULL,
    action         VARCHAR(50)  NOT NULL,
    target_type    VARCHAR(30)  NOT NULL,
    target_id      BIGINT,
    target_label   VARCHAR(150),
    details        VARCHAR(500),
    created_at     DATETIME(6)  NOT NULL,
    PRIMARY KEY (id)
) ENGINE = InnoDB;

-- The admin page lists the newest entries first.
CREATE INDEX idx_admin_audit_created ON admin_audit_log (created_at DESC);
