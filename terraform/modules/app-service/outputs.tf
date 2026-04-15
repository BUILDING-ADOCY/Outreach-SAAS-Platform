output "service_name" {
  value = "${var.project_name}-${var.environment}-app"
}

output "container_image" {
  value = var.image
}

output "runtime_contract" {
  value = {
    port   = var.port
    cpu    = var.cpu
    memory = var.memory
    region = var.region
  }
}
