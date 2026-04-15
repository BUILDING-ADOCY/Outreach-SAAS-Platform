output "instance_identifier" {
  value = "${var.project_name}-${var.environment}-postgres"
}

output "storage_contract" {
  value = {
    region               = var.region
    instance_class       = var.instance_class
    allocated_storage_gb = var.allocated_storage_gb
  }
}
