output "secret_identifiers" {
  value = [
    for secret_name in var.secret_names :
    "${var.project_name}/${var.environment}/${secret_name}"
  ]
}
