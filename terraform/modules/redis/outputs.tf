output "cluster_identifier" {
  value = "${var.project_name}-${var.environment}-redis"
}

output "runtime_contract" {
  value = {
    region    = var.region
    node_type = var.node_type
  }
}
