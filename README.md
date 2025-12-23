# Rifa da Sorte - Digital (Versão com Segurança)

Este é um sistema de gerenciamento de rifas online com uma área administrativa protegida por senha.

## Funcionalidades

- Interface para clientes escolherem números e fazerem reservas
- Área administrativa protegida por senha para gerenciar reservas
- Sistema de autenticação seguro com senhas criptografadas
- Capacidade de alterar a senha de administrador
- Integração com WhatsApp para notificação dos clientes
- Configuração do prêmio (nome, preço e imagem)
- Convite para compartilhamento da rifa
- Upload de imagem do prêmio diretamente pela interface administrativa
- Botão para retornar à tela inicial

## Segurança Implementada

### Autenticação de Administrador

O sistema agora utiliza autenticação segura baseada em sessões com as seguintes características:

1. **Senhas Criptografadas**: As senhas são armazenadas utilizando o algoritmo de hashing seguro do PHP (`password_hash`)
2. **Verificação de Sessão**: Uma vez autenticado, o administrador mantém uma sessão ativa durante a navegação
3. **Expiração de Sessão**: A sessão é automaticamente invalidada quando há erro de autenticação
4. **Alteração de Senha**: Os administradores podem alterar suas senhas a qualquer momento

### Senha Padrão

A senha padrão inicial é: `admin123`

**Importante**: Recomenda-se fortemente alterar esta senha imediatamente após a instalação.

## Como Usar

### Para Participantes

1. Acesse a página principal
2. Escolha os números desejados clicando sobre eles
3. Preencha seu nome completo e telefone
4. Clique em "RESERVAR AGORA"

### Para Administradores

1. Clique no botão de engrenagem no canto inferior direito
2. Informe a senha de administrador
3. Gerencie as reservas:
   - Marque reservas como "PAGAS"
   - Envie notificações via WhatsApp
   - Exclua reservas indesejadas
   - Realize o sorteio quando a rifa terminar
   - Altere a senha de administrador
   - Configure o prêmio (nome, preço e imagem)
   - Compartilhe convites da rifa
   - Volte para a tela inicial com um clique

## Estrutura do Projeto

- `index.html`: Página principal
- `app.js`: Lógica frontend da aplicação
- `api.php`: Backend com persistência em arquivo JSON
- `rifa_data.json`: Arquivo de dados (gerado automaticamente)
- `uploads/`: Diretório para armazenamento das imagens enviadas (criado automaticamente)

## Requisitos

- Servidor web com suporte a PHP 7.0+
- Navegador moderno com suporte a JavaScript

## Solução de Problemas

### Erro "Sessão expirada" ao alterar senha

Se você receber uma mensagem de "sessão expirada" ao tentar alterar a senha, pode ser um dos seguintes motivos:

1. **Senha atual incorreta**: Certifique-se de digitar corretamente a senha atual
2. **Sessão realmente expirada**: Em caso de inatividade prolongada, faça logout e login novamente

### Configuração do Prêmio

Na área administrativa, você pode configurar:
- Nome do prêmio
- Preço por ponto
- Imagem do prêmio

Para alterar a imagem do prêmio:
1. Clique no campo "Enviar Imagem do Prêmio"
2. Selecione uma imagem do seu dispositivo (formatos suportados: JPG, JPEG, PNG, GIF)
3. Clique em "Salvar Configurações"

As imagens enviadas serão armazenadas no diretório `uploads/` e terão nomes únicos para evitar conflitos.

### Outras considerações

1. Sempre utilize uma senha forte para a área administrativa
2. Não compartilhe a senha de administrador
3. Altere a senha padrão imediatamente após a instalação
4. Mantenha os arquivos do sistema em um local seguro

## Suporte

Em caso de problemas, verifique o console do navegador e os logs do servidor.