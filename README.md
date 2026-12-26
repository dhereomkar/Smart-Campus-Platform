# Smart Campus Platform
 
A full-stack campus application with a React web app, a Spring Boot API and a MariaDB database, containerized with Docker and deployed on Kubernetes (Amazon EKS).
 
## Contents
 
1. [Tech stack](#tech-stack)
2. [Architecture](#architecture)
3. [Repository structure](#repository-structure)
4. [Run locally with Docker](#run-locally-with-docker)
5. [AWS infrastructure](#aws-infrastructure)
6. [Kubernetes deployment](#kubernetes-deployment)
7. [Kubernetes objects used](#kubernetes-objects-used)
8. [Operations: scale, self-heal, update](#operations-scale-self-heal-update)
9. [Troubleshooting](#troubleshooting)
10. [Security notes](#security-notes)
11. [Clean up](#clean-up)
 
## Tech stack
 
| Layer | Technology |
|---|---|
| Frontend | React + Vite, served on port 80 |
| Backend | Java 17, Spring Boot, Maven, port 8080 |
| Database | MariaDB (database name `student_db`) on Amazon RDS |
| Containers | Docker, Amazon ECR |
| Orchestration | Kubernetes on Amazon EKS |
| Ingress | AWS Load Balancer Controller (ALB) |
| Control machine | Amazon EC2 (Ubuntu) with AWS CLI, kubectl, Docker |
 
## Architecture
 
```
Internet
   |
[ Ingress: AWS Application Load Balancer ]
   |-- /      -> Service: student-registration-web -> Deployment (2 pods)
   |-- /api   -> Service: student-registration-api -> Deployment (2-4 pods, autoscaled)
                                                         |
                                                  Amazon RDS (MariaDB)
 
DaemonSet: one node-logger pod on every worker node
```
 
The `/api` path must match how the backend routes are defined. If your controllers use a different prefix, change the paths in `k8s/06-ingress.yaml`.
 
## Repository structure
 
```
.
├── campus-web/        # React + Vite frontend (Dockerfile inside)
├── campus-api/        # Spring Boot backend (Dockerfile inside)
├── k8s/               # Kubernetes manifests (this guide)
│   ├── 00-namespace.yaml
│   ├── 01-configmap.yaml
│   ├── 02-secret.example.yaml
│   ├── 03-backend.yaml
│   ├── 04-frontend.yaml
│   ├── 05-daemonset.yaml
│   ├── 06-ingress.yaml
│   └── 07-hpa.yaml
└── README.md
```
 
If your folders sit inside a parent folder, adjust the build paths in the commands below.
 
## Run locally with Docker
 
```bash
docker compose up --build
```
 
Use this first to confirm the app works before moving to Kubernetes. If it does not work in Docker Compose, it will not work in Kubernetes.
 
## AWS infrastructure
 
| Resource | Purpose |
|---|---|
| EC2 instance (Ubuntu) | Control machine where all commands are run |
| EKS cluster `SCP` (region `ap-south-1`) | Runs the application |
| EKS node group | Worker nodes (`t3.medium`, 2 nodes) |
| RDS MariaDB | Database `student_db` |
| ECR repositories | `student-registration-api`, `student-registration-web` |
 
### 1. Give the EC2 instance AWS access
 
Either attach an IAM role to the instance, or run `aws configure` with an IAM user's access keys. Use an IAM user, never root keys.
 
```bash
aws sts get-caller-identity
```
 
### 2. Install the tools (Ubuntu)
 
```bash
sudo apt update
sudo apt install -y docker.io git curl awscli unzip
sudo systemctl enable --now docker
 
curl -LO "https://dl.k8s.io/release/$(curl -Ls https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl"
chmod +x kubectl && sudo mv kubectl /usr/local/bin/
 
curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
```
 
### 3. Connect kubectl to the cluster
 
```bash
aws eks update-kubeconfig --region ap-south-1 --name SCP
kubectl get nodes
```
 
All nodes must show `Ready`. If the command times out, allow your EC2 security group on port 443 in the EKS cluster security group. If it says `Unauthorized`, add your IAM identity as an EKS access entry with the `AmazonEKSClusterAdminPolicy`.
 
### 4. Worker nodes
 
The cluster needs a node group. The nodes use their own IAM role (for example `AmazonEKSNodeRole`) with these three policies: `AmazonEKSWorkerNodePolicy`, `AmazonEKS_CNI_Policy`, `AmazonEC2ContainerRegistryReadOnly`. This is a different role from the cluster role.
 
### 5. Let the cluster reach the database
 
In the RDS security group, add an inbound rule for MariaDB/MySQL (port 3306) with the source set to the EKS cluster security group. RDS and EKS should be in the same VPC. Create the empty database once:
 
```sql
CREATE DATABASE IF NOT EXISTS student_db;
```
 
The API creates its tables on first start.
 
### 6. Ingress prerequisites
 
- Install the AWS Load Balancer Controller (follow the official AWS guide).
- Tag the public subnets with `kubernetes.io/role/elb = 1`.
- Install the metrics-server add-on if you want the autoscaler to work.
 
## Kubernetes deployment
 
### Build and push the images
 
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
 
`VITE_API_URL` is read when the web image is built, so changing it later in Kubernetes has no effect. The web Dockerfile must declare `ARG VITE_API_URL` before the build step.
 
### Deploy
 
The account ID and database endpoint are placeholders in the YAML files so they are not published. Fill them in while applying, without editing the files.
 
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
 
### Verify
 
```bash
kubectl get all -n student-registration
kubectl get ingress -n student-registration
kubectl get daemonset -n student-registration
```
 
The `ADDRESS` of the Ingress is the website URL. Open it in a browser.
 
### Deployment status
 
Tick each item as you complete it.
 
- [ ] EKS cluster running and kubectl connected
- [ ] Worker nodes `Ready`
- [ ] Images pushed to ECR
- [ ] Pods `Running`
- [ ] Ingress address working in the browser
- [ ] Data saved to the database through the app
 
## Kubernetes objects used
 
| Object | File | Purpose |
|---|---|---|
| Namespace | `00-namespace.yaml` | Keeps project resources separate |
| ConfigMap | `01-configmap.yaml` | Database URL, non-secret settings |
| Secret | created by command | Database username and password |
| Deployment + Service (API) | `03-backend.yaml` | Runs the Spring Boot API with 2 replicas, probes and resource limits |
| Deployment + Service (web) | `04-frontend.yaml` | Runs the React app with 2 replicas |
| DaemonSet | `05-daemonset.yaml` | One pod on every node |
| Ingress | `06-ingress.yaml` | Exposes the app through an AWS ALB |
| HorizontalPodAutoscaler | `07-hpa.yaml` | Scales the API between 2 and 4 pods at 70% CPU |
 
The database runs on Amazon RDS, outside the cluster, so no StatefulSet is used in this deployment.
 
## Operations: scale, self-heal, update
 
```bash
# Scale
kubectl scale deployment student-registration-api -n student-registration --replicas=4
 
# Self-healing: delete a pod and watch Kubernetes replace it
kubectl delete pod <pod-name> -n student-registration
kubectl get pods -n student-registration -w
 
# Rolling update and rollback
kubectl set image deployment/student-registration-api api=<registry>/student-registration-api:v2 -n student-registration
kubectl rollout status deployment/student-registration-api -n student-registration
kubectl rollout undo deployment/student-registration-api -n student-registration
 
# Logs
kubectl logs deployment/student-registration-api -n student-registration
```
 
## Troubleshooting
 
These are real problems met while setting this up.
 
| Symptom | Cause | Fix |
|---|---|---|
| `Unable to locate credentials` | EC2 has no IAM role or access keys | Attach an IAM role or run `aws configure` |
| `kubectl: command not found` | kubectl not installed | Install it (see above) |
| `kubectl` shows `i/o timeout` | Cluster security group blocks the EC2 on port 443 | Add an inbound HTTPS rule from the EC2 security group |
| `Unauthorized` | IAM identity not added to the cluster | Create an EKS access entry with a cluster admin policy |
| `No resources found` for nodes | No worker nodes | Create a node group and check its status |
| `service principals [ec2.amazonaws.com] were not found in the trust relationships` | Cluster role used as the node role | Create a separate node role for EC2 |
| `ImagePullBackOff` | Wrong image name or tag, or image not pushed | Check the image path and `aws ecr list-images` |
| `CrashLoopBackOff` | Wrong database host, user or password | `kubectl logs <pod> -n student-registration` |
| `CreateContainerConfigError` | Secret missing in the namespace | Recreate the secret in `student-registration` |
| Ingress has no address | Load Balancer Controller missing or subnet tag missing | Install the controller and tag the public subnets |
| API cannot reach the database | RDS security group missing a rule | Allow port 3306 from the EKS cluster security group |
 
## Security notes
 
- Never commit database passwords, access keys or `.env` files. The Secret is created from the command line, and `02-secret.example.yaml` contains no real values.
- Do not use root account access keys. Use an IAM user or role and delete unused keys.
- If a password was ever written in `application.properties` and pushed to a public repository, change it in RDS.
- Keep the database private. Allow access only from the EKS cluster security group.
 
## Clean up
 
EKS nodes, the load balancer, RDS and EC2 are billed by the hour. When finished:
 
```bash
kubectl delete namespace student-registration
```
 
Then delete the node group and the cluster in the EKS console, and stop or delete the RDS and EC2 instances you no longer need.
 
## Author
 
Omkar Dhere
