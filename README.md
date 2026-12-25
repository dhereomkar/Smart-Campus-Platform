# Kubernetes manifests: Smart Campus Platform on AWS EKS

Deploys the web app (`campus-web`, port 80) and API (`campus-api`, Spring Boot, port 8080)
on Amazon EKS, using a MariaDB database on Amazon RDS (`student_db`).

| File | Kubernetes object |
|---|---|
| `00-namespace.yaml` | Namespace |
| `01-configmap.yaml` | ConfigMap (database URL) |
| `02-secret.example.yaml` | Secret (example only, no real values) |
| `03-backend.yaml` | Deployment + Service for the API |
| `04-frontend.yaml` | Deployment + Service for the web app |
| `05-daemonset.yaml` | DaemonSet (one pod per node) |
| `06-ingress.yaml` | Ingress (AWS ALB) |
| `07-hpa.yaml` | HorizontalPodAutoscaler |

## Before you start

- An EKS cluster with worker nodes in `Ready` state (`kubectl get nodes`)
- RDS MariaDB with a database named `student_db`, reachable from the cluster
  (RDS security group allows port 3306 from the EKS cluster security group)
- AWS Load Balancer Controller installed, and metrics-server for the HPA

## 1. Build and push the images

```bash
export REGION=ap-south-1
export ACCOUNT_ID=<your-aws-account-id>
export REGISTRY=$ACCOUNT_ID.dkr.ecr.$REGION.amazonaws.com

aws ecr create-repository --repository-name student-registration-api --region $REGION
aws ecr create-repository --repository-name student-registration-web --region $REGION
aws ecr get-login-password --region $REGION | docker login --username AWS --password-stdin $REGISTRY

docker build -t $REGISTRY/student-registration-api:v1 ./campus-api
docker build --build-arg VITE_API_URL=/api -t $REGISTRY/student-registration-web:v1 ./campus-web
docker push $REGISTRY/student-registration-api:v1
docker push $REGISTRY/student-registration-web:v1
```

## 2. Deploy

Account ID and database endpoint are placeholders in the files so they are not
published. Fill them in while applying, without editing the files:

```bash
export ACCOUNT_ID=<your-aws-account-id>
export RDS_ENDPOINT=<your-rds-endpoint>

kubectl apply -f k8s/00-namespace.yaml

kubectl create secret generic student-registration-secret -n student-registration \
  --from-literal=SPRING_DATASOURCE_USERNAME='<db-user>' \
  --from-literal=SPRING_DATASOURCE_PASSWORD='<db-password>'

for f in k8s/01-configmap.yaml k8s/03-backend.yaml k8s/04-frontend.yaml \
         k8s/05-daemonset.yaml k8s/06-ingress.yaml k8s/07-hpa.yaml; do
  sed -e "s|<ACCOUNT_ID>|$ACCOUNT_ID|g" -e "s|<RDS_ENDPOINT>|$RDS_ENDPOINT|g" $f | kubectl apply -f -
done
```

## 3. Verify

```bash
kubectl get all -n student-registration
kubectl get ingress -n student-registration
```
The ADDRESS shown for the Ingress is the website URL.

## Troubleshooting

| Symptom | Check |
|---|---|
| `ImagePullBackOff` | Image name or tag, and that the push succeeded |
| `CrashLoopBackOff` | `kubectl logs <pod> -n student-registration` (database host, user, password) |
| `CreateContainerConfigError` | The secret was created in the right namespace |
| Ingress has no address | Load Balancer Controller installed; subnet tag `kubernetes.io/role/elb = 1` |

## Clean up

```bash
kubectl delete namespace student-registration
```
