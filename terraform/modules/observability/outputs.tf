output "alert_destination" {
  value = {
    email       = var.alert_email
    metric_ns   = "${var.project_name}/${var.environment}"
    trace_scope = "${var.project_name}-${var.environment}"
    region      = var.region
  }
}
